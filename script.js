const API_URL = 'https://vibe-proxy-gqv4.onrender.com/v1/chat/completions';
const API_HEADERS = {
  'Content-Type': 'application/json',
  Authorization: 'Bearer sk-vibe-summer-2026',
};

const topicForm = document.getElementById('topicForm');
const topicInput = document.getElementById('topicInput');
const topicList = document.getElementById('topicList');
const topicLoading = document.getElementById('topicLoading');
const draftSection = document.getElementById('draftSection');
const draftPlaceholder = document.getElementById('draftPlaceholder');
const essayDraft = document.getElementById('essayDraft');
const draftTitle = document.getElementById('draftTitle');
const approveDraftBtn = document.getElementById('approveDraftBtn');
const finalSection = document.getElementById('finalSection');
const finalPlaceholder = document.getElementById('finalPlaceholder');
const finalEssay = document.getElementById('finalEssay');
const scheduleForm = document.getElementById('scheduleForm');
const scheduleTask = document.getElementById('scheduleTask');
const scheduleDay = document.getElementById('scheduleDay');
const scheduleTime = document.getElementById('scheduleTime');
const scheduleList = document.getElementById('scheduleList');
const statusTitle = document.getElementById('statusTitle');
const statusText = document.getElementById('statusText');

let selectedTopic = '';
let draftEssay = '';
let scheduleItems = [];

function setStatus(title, text) {
  statusTitle.textContent = title;
  statusText.textContent = text;
}

function showLoading(message) {
  topicLoading.classList.remove('hidden');
  topicLoading.textContent = message;
}

function hideLoading() {
  topicLoading.classList.add('hidden');
}

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function removeScheduleItem(index) {
  scheduleItems = scheduleItems.filter((_, itemIndex) => itemIndex !== index);
  renderSchedule();
}

function renderSchedule() {
  if (!scheduleItems.length) {
    scheduleList.innerHTML = '<li class="schedule-item"><span>No tasks yet. Add one to build your plan.</span></li>';
    return;
  }

  scheduleList.innerHTML = scheduleItems
    .map(
      (item, index) => `
        <li class="schedule-item">
          <label class="schedule-label">
            <input type="checkbox" data-index="${index}" />
            <div>
              <strong>${escapeHtml(item.task)}</strong>
              <span>${escapeHtml(item.day)} • ${escapeHtml(item.time)}</span>
            </div>
          </label>
        </li>
      `
    )
    .join('');

  scheduleList.querySelectorAll('input[type="checkbox"]').forEach((checkbox) => {
    checkbox.addEventListener('change', (event) => {
      const index = Number(event.target.dataset.index);
      if (event.target.checked) {
        removeScheduleItem(index);
      }
    });
  });
}

function parseTopics(rawText) {
  const lines = rawText
    .split(/\n+/)
    .map((line) => line.replace(/^[-*•\d.]+\s*/, '').trim())
    .filter(Boolean);

  if (lines.length >= 5) {
    return lines.slice(0, 5);
  }

  const fallback = rawText.match(/[^.!?]+[.!?]?/g) || [];
  return fallback.map((item) => item.trim()).filter(Boolean).slice(0, 5);
}

async function callAgent(prompt) {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: API_HEADERS,
    body: JSON.stringify({
      model: 'class-chat-model',
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    throw new Error(`Request failed with ${response.status}`);
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content?.trim() || 'No response returned.';
}

async function loadTopics(query = '') {
  topicList.innerHTML = '';
  showLoading('Generating fresh topic ideas...');

  const prompt = `You are Agent 1, the idea generator. Create exactly 5 essay topic ideas for students ages 12 to 18. Keep the topics school-appropriate, engaging, and specific enough for an essay. Respond as a simple numbered list with only the topic text. ${query ? `Focus on: ${query}` : ''}`;

  try {
    const reply = await callAgent(prompt);
    const topics = parseTopics(reply);

    hideLoading();
    if (topics.length) {
      topicList.innerHTML = topics
        .map((topic) => `<button class="topic-chip" type="button">${topic}</button>`)
        .join('');

      topicList.querySelectorAll('button').forEach((button) => {
        button.addEventListener('click', () => selectTopic(button.textContent));
      });
    } else {
      topicList.innerHTML = '<p>No topics available right now. Try a different search.</p>';
    }
  } catch (error) {
    hideLoading();
    topicList.innerHTML = '<p>Unable to load topics right now. Please try again.</p>';
    console.error(error);
  }
}

async function selectTopic(topic) {
  selectedTopic = topic;
  draftSection.classList.add('hidden');
  draftPlaceholder.classList.remove('hidden');
  finalSection.classList.add('hidden');
  finalPlaceholder.classList.remove('hidden');
  finalEssay.innerHTML = '';
  essayDraft.value = '';
  setStatus('Writing draft', `Creating an essay about “${topic}”...`);
  showLoading('Crafting a draft essay...');

  const prompt = `You are Agent 2, the content creator. Write a polished essay about the topic: ${topic}. The essay should be appropriate for ages 12 to 18, around 450 to 600 words, and include a clear title, introduction, body, and conclusion. Return only the essay text.`;

  try {
    const reply = await callAgent(prompt);
    draftEssay = reply;
    draftTitle.textContent = `Draft for: ${topic}`;
    essayDraft.value = reply;
    draftPlaceholder.classList.add('hidden');
    draftSection.classList.remove('hidden');
    hideLoading();
    setStatus('Editing draft', 'Review the draft and approve it when ready.');
  } catch (error) {
    hideLoading();
    essayDraft.value = 'Unable to generate the essay. Please try again.';
    draftPlaceholder.classList.add('hidden');
    draftSection.classList.remove('hidden');
    console.error(error);
  }
}

async function finalizeEssay() {
  const polishedDraft = essayDraft.value.trim();
  if (!polishedDraft) {
    return;
  }

  draftEssay = polishedDraft;
  setStatus('Polishing final copy', 'The final editor is reviewing grammar and clarity...');
  showLoading('Reviewing and polishing the essay...');

  const prompt = `You are Agent 3, the reviewer. Improve the essay for grammar, spelling, punctuation, and clarity while preserving the original meaning. Keep the title and the overall structure. Return only the polished essay text. Essay:\n\n${polishedDraft}`;

  try {
    const reply = await callAgent(prompt);
    finalEssay.innerHTML = reply.replace(/\n/g, '<br><br>');
    finalPlaceholder.classList.add('hidden');
    finalSection.classList.remove('hidden');
    hideLoading();
    setStatus('Finished', 'Your final essay is ready.');
  } catch (error) {
    hideLoading();
    finalEssay.innerHTML = 'Unable to finalize the essay. Please try again.';
    finalPlaceholder.classList.add('hidden');
    finalSection.classList.remove('hidden');
    console.error(error);
  }
}

topicForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const query = topicInput.value.trim();
  loadTopics(query);
});

approveDraftBtn.addEventListener('click', finalizeEssay);

scheduleForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const task = scheduleTask.value.trim();

  if (!task) {
    return;
  }

  scheduleItems.push({
    task,
    day: scheduleDay.value,
    time: scheduleTime.value,
  });

  scheduleTask.value = '';
  renderSchedule();
});

window.addEventListener('DOMContentLoaded', () => {
  setStatus('Finding topics', 'Loading ideas from the studio.');
  renderSchedule();
  loadTopics();
});
