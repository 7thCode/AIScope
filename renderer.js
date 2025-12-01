// グローバル変数
let apiKey = localStorage.getItem('grok_api_key') || '';
let searchApiKey = localStorage.getItem('brave_search_api_key') || '';
let analysisHistory = JSON.parse(localStorage.getItem('analysis_history') || '[]');
let sentimentChart = null;
let currentSearchResults = null; // 現在の検索結果を保持

// DOM要素
const textInput = document.getElementById('textInput');
const analyzeBtn = document.getElementById('analyzeBtn');
const clearBtn = document.getElementById('clearBtn');
const settingsBtn = document.getElementById('settingsBtn');
const analyzeBtnText = document.getElementById('analyzeBtnText');
const analyzeBtnLoading = document.getElementById('analyzeBtnLoading');
const errorMessage = document.getElementById('errorMessage');

const sentimentResults = document.getElementById('sentimentResults');
const topicsResults = document.getElementById('topicsResults');
const summaryResults = document.getElementById('summaryResults');
const historyList = document.getElementById('historyList');

const settingsModal = document.getElementById('settingsModal');
const apiKeyInput = document.getElementById('apiKeyInput');
const searchApiKeyInput = document.getElementById('searchApiKeyInput');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const cancelSettingsBtn = document.getElementById('cancelSettingsBtn');

// Web検索関連のDOM要素
const tabBtns = document.querySelectorAll('.tab-btn');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const analyzeSearchBtn = document.getElementById('analyzeSearchBtn');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const settingsBtn2 = document.getElementById('settingsBtn2');
const searchBtnText = document.getElementById('searchBtnText');
const searchBtnLoading = document.getElementById('searchBtnLoading');
const analyzeSearchBtnText = document.getElementById('analyzeSearchBtnText');
const analyzeSearchBtnLoading = document.getElementById('analyzeSearchBtnLoading');
const searchErrorMessage = document.getElementById('searchErrorMessage');
const searchResultsSection = document.getElementById('searchResultsSection');
const searchResultsList = document.getElementById('searchResultsList');

// 初期化
document.addEventListener('DOMContentLoaded', () => {
    initializeChart();
    renderHistory();

    // APIキーが設定されていない場合は設定モーダルを表示
    if (!apiKey) {
        showSettings();
    }
});

// イベントリスナー
analyzeBtn.addEventListener('click', analyzeText);
clearBtn.addEventListener('click', clearInput);
settingsBtn.addEventListener('click', showSettings);
settingsBtn2.addEventListener('click', showSettings);
saveSettingsBtn.addEventListener('click', saveSettings);
cancelSettingsBtn.addEventListener('click', hideSettings);

// Web検索関連のイベントリスナー
tabBtns.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});
searchBtn.addEventListener('click', performSearch);
analyzeSearchBtn.addEventListener('click', analyzeSearch);
clearSearchBtn.addEventListener('click', clearSearch);

// Enterキーでの検索は無効化（明示的にボタンクリックのみ）
// searchInput.addEventListener('keydown', (e) => {
//     if (e.key === 'Enter') {
//         e.preventDefault();
//         performSearch();
//     }
// });

// Enterキーでの分析は無効化（改行のみ）
// textInput.addEventListener('keydown', (e) => {
//     if (e.key === 'Enter' && !e.shiftKey) {
//         e.preventDefault();
//         analyzeText();
//     }
// });

// モーダル外クリックで閉じる
settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) {
        hideSettings();
    }
});

// テキスト分析
async function analyzeText() {
    const text = textInput.value.trim();

    if (!text) {
        showError('分析するテキストを入力してください');
        return;
    }

    if (!apiKey) {
        showError('APIキーが設定されていません。設定ボタンからAPIキーを入力してください。');
        showSettings();
        return;
    }

    // ローディング状態
    setLoading(true);
    hideError();

    try {
        const result = await window.electronAPI.analyzeText(text, apiKey);

        if (!result.success) {
            throw new Error(result.error);
        }

        // 結果を表示
        displayResults(result.data);

        // 履歴に追加
        addToHistory(result.data);

        // グラフを更新
        updateChart(result.data);

    } catch (error) {
        showError(error.message || '分析中にエラーが発生しました');
        console.error('Analysis error:', error);
    } finally {
        setLoading(false);
    }
}

// 結果表示
function displayResults(data) {
    // 感情スコア表示
    sentimentResults.innerHTML = `
    <div class="sentiment-scores">
      <div class="sentiment-item positive">
        <div class="sentiment-label">ポジティブ</div>
        <div class="sentiment-value">${data.sentiment.positive}%</div>
        <div class="sentiment-bar">
          <div class="sentiment-bar-fill" style="width: ${data.sentiment.positive}%"></div>
        </div>
      </div>
      <div class="sentiment-item negative">
        <div class="sentiment-label">ネガティブ</div>
        <div class="sentiment-value">${data.sentiment.negative}%</div>
        <div class="sentiment-bar">
          <div class="sentiment-bar-fill" style="width: ${data.sentiment.negative}%"></div>
        </div>
      </div>
      <div class="sentiment-item neutral">
        <div class="sentiment-label">ニュートラル</div>
        <div class="sentiment-value">${data.sentiment.neutral}%</div>
        <div class="sentiment-bar">
          <div class="sentiment-bar-fill" style="width: ${data.sentiment.neutral}%"></div>
        </div>
      </div>
    </div>
  `;

    // トピック・キーワード表示
    topicsResults.innerHTML = `
    <div>
      <h3 style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: var(--spacing-sm);">トピック</h3>
      <div class="tags-container">
        ${data.topics.map(topic => `<span class="tag">🏷️ ${topic}</span>`).join('')}
      </div>
    </div>
    <div style="margin-top: var(--spacing-lg);">
      <h3 style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: var(--spacing-sm);">キーワード</h3>
      <div class="tags-container">
        ${data.keywords.map(keyword => `<span class="tag">🔑 ${keyword}</span>`).join('')}
      </div>
    </div>
  `;

    // 要約表示
    summaryResults.innerHTML = `
    <div class="summary-text">${data.summary}</div>
  `;
}

// グラフ初期化
function initializeChart() {
    const ctx = document.getElementById('sentimentChart').getContext('2d');

    sentimentChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                {
                    label: 'ポジティブ',
                    data: [],
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.4,
                    fill: true
                },
                {
                    label: 'ネガティブ',
                    data: [],
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    tension: 0.4,
                    fill: true
                },
                {
                    label: 'ニュートラル',
                    data: [],
                    borderColor: '#6b7280',
                    backgroundColor: 'rgba(107, 114, 128, 0.1)',
                    tension: 0.4,
                    fill: true
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        color: '#a1a1aa',
                        font: {
                            size: 12
                        }
                    }
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: 'rgba(26, 26, 36, 0.9)',
                    titleColor: '#e4e4e7',
                    bodyColor: '#a1a1aa',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    },
                    ticks: {
                        color: '#71717a',
                        callback: function (value) {
                            return value + '%';
                        }
                    }
                },
                x: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    },
                    ticks: {
                        color: '#71717a',
                        maxRotation: 45,
                        minRotation: 45
                    }
                }
            },
            interaction: {
                mode: 'nearest',
                axis: 'x',
                intersect: false
            }
        }
    });
}

// グラフ更新
function updateChart(data) {
    const timestamp = new Date(data.timestamp).toLocaleTimeString('ja-JP', {
        hour: '2-digit',
        minute: '2-digit'
    });

    // 最大10件まで表示
    if (sentimentChart.data.labels.length >= 10) {
        sentimentChart.data.labels.shift();
        sentimentChart.data.datasets.forEach(dataset => dataset.data.shift());
    }

    sentimentChart.data.labels.push(timestamp);
    sentimentChart.data.datasets[0].data.push(data.sentiment.positive);
    sentimentChart.data.datasets[1].data.push(data.sentiment.negative);
    sentimentChart.data.datasets[2].data.push(data.sentiment.neutral);

    sentimentChart.update();
}

// 履歴管理
function addToHistory(data) {
    analysisHistory.unshift(data);

    // 最大20件まで保存
    if (analysisHistory.length > 20) {
        analysisHistory = analysisHistory.slice(0, 20);
    }

    localStorage.setItem('analysis_history', JSON.stringify(analysisHistory));
    renderHistory();
}

function renderHistory() {
    if (analysisHistory.length === 0) {
        historyList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📜</div>
        <div class="empty-state-text">分析履歴がここに表示されます</div>
      </div>
    `;
        return;
    }

    historyList.innerHTML = analysisHistory.map((item, index) => {
        const date = new Date(item.timestamp);
        const timeString = date.toLocaleString('ja-JP', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        const sentimentEmoji =
            item.sentiment.overall === 'positive' ? '😊' :
                item.sentiment.overall === 'negative' ? '😟' : '😐';

        return `
      <div class="history-item" onclick="loadHistoryItem(${index})">
        <div class="history-timestamp">${sentimentEmoji} ${timeString}</div>
        <div class="history-preview">${item.originalText}</div>
      </div>
    `;
    }).join('');
}

function loadHistoryItem(index) {
    const item = analysisHistory[index];
    textInput.value = item.originalText;
    displayResults(item);
}

// UI制御
function setLoading(loading) {
    analyzeBtn.disabled = loading;
    if (loading) {
        analyzeBtnText.style.display = 'none';
        analyzeBtnLoading.style.display = 'inline-block';
    } else {
        analyzeBtnText.style.display = 'inline';
        analyzeBtnLoading.style.display = 'none';
    }
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
    setTimeout(() => {
        hideError();
    }, 5000);
}

function hideError() {
    errorMessage.classList.remove('show');
}

function clearInput() {
    textInput.value = '';
    textInput.focus();
}

// 設定モーダル
function showSettings() {
    apiKeyInput.value = apiKey;
    searchApiKeyInput.value = searchApiKey;
    settingsModal.classList.add('show');
    apiKeyInput.focus();
}

function hideSettings() {
    settingsModal.classList.remove('show');
}

async function saveSettings() {
    const newApiKey = apiKeyInput.value.trim();
    const newSearchApiKey = searchApiKeyInput.value.trim();

    if (!newApiKey && !newSearchApiKey) {
        alert('少なくとも1つのAPIキーを入力してください');
        return;
    }

    if (newApiKey) {
        apiKey = newApiKey;
        localStorage.setItem('grok_api_key', apiKey);
        await window.electronAPI.saveApiKey(apiKey);
    }

    if (newSearchApiKey) {
        searchApiKey = newSearchApiKey;
        localStorage.setItem('brave_search_api_key', searchApiKey);
        await window.electronAPI.saveSearchApiKey(searchApiKey);
    }

    hideSettings();
    showError('APIキーを保存しました');
    setTimeout(hideError, 2000);
}

// タブ切り替え
function switchTab(tabName) {
    // タブボタンの切り替え
    tabBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    // タブコンテンツの切り替え
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });

    if (tabName === 'text') {
        document.getElementById('textTab').classList.add('active');
    } else if (tabName === 'search') {
        document.getElementById('searchTab').classList.add('active');
    }
}

// Web検索実行
async function performSearch() {
    const query = searchInput.value.trim();

    if (!query) {
        showSearchError('検索キーワードを入力してください');
        return;
    }

    if (!searchApiKey) {
        showSearchError('Brave Search APIキーが設定されていません。設定ボタンからAPIキーを入力してください。');
        showSettings();
        return;
    }

    // ローディング状態
    setSearchLoading(true);
    hideSearchError();
    searchResultsSection.style.display = 'none';
    analyzeSearchBtn.style.display = 'none';

    try {
        const result = await window.electronAPI.searchWeb(query, searchApiKey, {
            count: 10
        });

        if (!result.success) {
            throw new Error(result.error);
        }

        currentSearchResults = result.data;
        displaySearchResults(result.data);
        analyzeSearchBtn.style.display = 'inline-block';

    } catch (error) {
        showSearchError(error.message || 'Web検索中にエラーが発生しました');
        console.error('Search error:', error);
    } finally {
        setSearchLoading(false);
    }
}

// 検索結果表示
function displaySearchResults(data) {
    searchResultsSection.style.display = 'block';

    if (!data.items || data.items.length === 0) {
        searchResultsList.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🔍</div>
                <div class="empty-state-text">検索結果が見つかりませんでした</div>
            </div>
        `;
        return;
    }

    searchResultsList.innerHTML = data.items.map(item => `
        <div class="search-result-item">
            <a href="${item.url}" target="_blank" class="search-result-title">
                ${item.title}
            </a>
            <div class="search-result-url">${item.url}</div>
            <div class="search-result-description">${item.description}</div>
            ${item.age || item.language ? `
                <div class="search-result-meta">
                    ${item.age ? `<span>📅 ${item.age}</span>` : ''}
                    ${item.language ? `<span>🌐 ${item.language}</span>` : ''}
                </div>
            ` : ''}
        </div>
    `).join('');
}

// 検索結果を分析
async function analyzeSearch() {
    if (!currentSearchResults) {
        showSearchError('検索結果がありません');
        return;
    }

    if (!apiKey) {
        showSearchError('Grok APIキーが設定されていません。設定ボタンからAPIキーを入力してください。');
        showSettings();
        return;
    }

    // ローディング状態
    setAnalyzeSearchLoading(true);
    hideSearchError();

    try {
        const result = await window.electronAPI.analyzeSearchResults(currentSearchResults, apiKey);

        if (!result.success) {
            throw new Error(result.error);
        }

        // 結果を表示
        displayResults(result.data);

        // 履歴に追加
        addToHistory(result.data);

        // グラフを更新
        updateChart(result.data);

        // テキスト分析タブに切り替え
        switchTab('text');

        // 成功メッセージ
        showError('検索結果の分析が完了しました');
        setTimeout(hideError, 3000);

    } catch (error) {
        showSearchError(error.message || '検索結果の分析中にエラーが発生しました');
        console.error('Analysis error:', error);
    } finally {
        setAnalyzeSearchLoading(false);
    }
}

// 検索クリア
function clearSearch() {
    searchInput.value = '';
    searchResultsSection.style.display = 'none';
    analyzeSearchBtn.style.display = 'none';
    currentSearchResults = null;
    hideSearchError();
    searchInput.focus();
}

// 検索エラー表示
function showSearchError(message) {
    searchErrorMessage.textContent = message;
    searchErrorMessage.classList.add('show');
    setTimeout(() => {
        hideSearchError();
    }, 5000);
}

function hideSearchError() {
    searchErrorMessage.classList.remove('show');
}

// 検索ローディング状態
function setSearchLoading(loading) {
    searchBtn.disabled = loading;
    if (loading) {
        searchBtnText.style.display = 'none';
        searchBtnLoading.style.display = 'inline-block';
    } else {
        searchBtnText.style.display = 'inline';
        searchBtnLoading.style.display = 'none';
    }
}

// 検索結果分析ローディング状態
function setAnalyzeSearchLoading(loading) {
    analyzeSearchBtn.disabled = loading;
    if (loading) {
        analyzeSearchBtnText.style.display = 'none';
        analyzeSearchBtnLoading.style.display = 'inline-block';
    } else {
        analyzeSearchBtnText.style.display = 'inline';
        analyzeSearchBtnLoading.style.display = 'none';
    }
}

