const https = require('https');
const zlib = require('zlib');

const BRAVE_SEARCH_ENDPOINT = 'https://api.search.brave.com/res/v1/web/search';

/**
 * Brave Search APIを使用してWeb検索を実行
 * @param {string} query - 検索クエリ
 * @param {string} apiKey - Brave Search APIキー
 * @param {Object} options - 検索オプション
 * @returns {Promise<Object>} 検索結果
 */
async function searchWeb(query, apiKey, options = {}) {
    if (!query || query.trim().length === 0) {
        throw new Error('検索クエリを入力してください');
    }

    if (!apiKey || apiKey.trim().length === 0) {
        throw new Error('Brave Search APIキーが設定されていません');
    }

    // デフォルトオプション
    const {
        count = 10,           // 取得する結果数（最大20）
        freshness = null      // 新鮮度フィルター (day, week, month, year)
    } = options;

    // URLパラメータを構築
    // 注: Brave Search APIの無料プランでは一部のパラメータが使用できない場合があります
    const params = new URLSearchParams({
        q: query,
        count: Math.min(count, 20).toString()
    });

    if (freshness) {
        params.append('freshness', freshness);
    }

    const url = `${BRAVE_SEARCH_ENDPOINT}?${params.toString()}`;

    return new Promise((resolve, reject) => {
        const requestOptions = {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
                'Accept-Encoding': 'gzip',
                'X-Subscription-Token': apiKey
            }
        };

        const req = https.request(url, requestOptions, (res) => {
            const chunks = [];

            res.on('data', (chunk) => {
                chunks.push(chunk);
            });

            res.on('end', () => {
                try {
                    // バッファを結合
                    const buffer = Buffer.concat(chunks);

                    // gzip圧縮されている場合は解凍
                    let data;
                    if (res.headers['content-encoding'] === 'gzip') {
                        data = zlib.gunzipSync(buffer).toString();
                    } else {
                        data = buffer.toString();
                    }

                    if (res.statusCode !== 200) {
                        let errorMessage = `API Error: ${res.statusCode}`;
                        try {
                            const errorData = JSON.parse(data);
                            console.error('Brave Search API Error:', errorData);
                            errorMessage = errorData.message || errorData.error || errorMessage;
                            if (errorData.description) {
                                errorMessage += ` - ${errorData.description}`;
                            }
                        } catch (e) {
                            console.error('Error response (raw):', data);
                        }
                        reject(new Error(errorMessage));
                        return;
                    }

                    const response = JSON.parse(data);

                    // 検索結果をフォーマット
                    const results = {
                        query: query,
                        totalResults: response.web?.results?.length || 0,
                        items: (response.web?.results || []).map(item => ({
                            title: item.title || '',
                            url: item.url || '',
                            description: item.description || '',
                            age: item.age || null,
                            language: item.language || null
                        })),
                        timestamp: new Date().toISOString()
                    };

                    if (results.totalResults === 0) {
                        reject(new Error('検索結果が見つかりませんでした'));
                        return;
                    }

                    resolve(results);

                } catch (error) {
                    console.error('Parse error:', error);
                    reject(new Error(`応答の解析に失敗しました: ${error.message}`));
                }
            });
        });

        req.on('error', (error) => {
            reject(new Error(`API接続エラー: ${error.message}`));
        });

        req.end();
    });
}

/**
 * 検索結果を分析用のテキストに変換
 * @param {Object} searchResults - 検索結果
 * @param {number} maxItems - 使用する最大アイテム数
 * @returns {string} 分析用テキスト
 */
function formatSearchResultsForAnalysis(searchResults, maxItems = 5) {
    if (!searchResults || !searchResults.items || searchResults.items.length === 0) {
        throw new Error('検索結果が空です');
    }

    const items = searchResults.items.slice(0, maxItems);

    let text = `検索クエリ: "${searchResults.query}"\n\n`;
    text += `検索結果 (上位${items.length}件):\n\n`;

    items.forEach((item, index) => {
        text += `${index + 1}. ${item.title}\n`;
        text += `   ${item.description}\n`;
        text += `   URL: ${item.url}\n\n`;
    });

    return text;
}

module.exports = {
    searchWeb,
    formatSearchResultsForAnalysis
};
