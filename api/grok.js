const https = require('https');

const GROK_API_ENDPOINT = 'https://api.x.ai/v1/chat/completions';
const GROK_MODEL = 'grok-2-latest';

/**
 * Grok APIを使用してテキストを分析
 * @param {string} text - 分析するテキスト
 * @param {string} apiKey - Grok APIキー
 * @returns {Promise<Object>} 分析結果
 */
async function analyzeText(text, apiKey) {
    if (!text || text.trim().length === 0) {
        throw new Error('分析するテキストを入力してください');
    }

    if (!apiKey || apiKey.trim().length === 0) {
        throw new Error('APIキーが設定されていません');
    }

    // 感情分析とトピック抽出のプロンプト
    const prompt = `以下のテキストを分析し、JSON形式で結果を返してください。

テキスト: """
${text}
"""

以下の形式で回答してください（JSON形式のみ、他の説明は不要）:
{
  "sentiment": {
    "positive": 0-100の数値,
    "negative": 0-100の数値,
    "neutral": 0-100の数値,
    "overall": "positive" | "negative" | "neutral"
  },
  "topics": ["トピック1", "トピック2", "トピック3"],
  "summary": "テキストの要約（100文字以内）",
  "keywords": ["キーワード1", "キーワード2", "キーワード3"]
}

注意: 必ずJSON形式のみで回答してください。`;

    const requestData = JSON.stringify({
        model: GROK_MODEL,
        messages: [
            {
                role: 'system',
                content: 'あなたは世論分析の専門家です。テキストから感情、トピック、キーワードを抽出し、JSON形式で返します。'
            },
            {
                role: 'user',
                content: prompt
            }
        ],
        temperature: 0.3,
        max_tokens: 1000
    });

    return new Promise((resolve, reject) => {
        const options = {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
                'Content-Length': Buffer.byteLength(requestData)
            }
        };

        const req = https.request(GROK_API_ENDPOINT, options, (res) => {
            let data = '';

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                try {
                    if (res.statusCode !== 200) {
                        let errorMessage = `API Error: ${res.statusCode}`;
                        try {
                            const errorData = JSON.parse(data);
                            console.error('Grok API Error Response:', errorData);
                            errorMessage = errorData.error?.message || errorData.message || errorMessage;
                            if (errorData.error?.type) {
                                errorMessage = `${errorData.error.type}: ${errorMessage}`;
                            }
                        } catch (e) {
                            console.error('Error response (raw):', data);
                        }
                        reject(new Error(errorMessage));
                        return;
                    }

                    const response = JSON.parse(data);
                    const content = response.choices[0]?.message?.content;

                    if (!content) {
                        reject(new Error('APIからの応答が空です'));
                        return;
                    }

                    // JSONを抽出（マークダウンのコードブロックを除去）
                    let jsonContent = content.trim();
                    if (jsonContent.startsWith('```json')) {
                        jsonContent = jsonContent.replace(/```json\n?/g, '').replace(/```\n?/g, '');
                    } else if (jsonContent.startsWith('```')) {
                        jsonContent = jsonContent.replace(/```\n?/g, '');
                    }

                    const analysis = JSON.parse(jsonContent);

                    // データ検証
                    if (!analysis.sentiment || !analysis.topics) {
                        reject(new Error('分析結果の形式が不正です'));
                        return;
                    }

                    resolve({
                        sentiment: analysis.sentiment,
                        topics: analysis.topics || [],
                        summary: analysis.summary || '',
                        keywords: analysis.keywords || [],
                        timestamp: new Date().toISOString(),
                        originalText: text.substring(0, 200) // 最初の200文字のみ保存
                    });

                } catch (error) {
                    reject(new Error(`応答の解析に失敗しました: ${error.message}`));
                }
            });
        });

        req.on('error', (error) => {
            reject(new Error(`API接続エラー: ${error.message}`));
        });

        req.write(requestData);
        req.end();
    });
}

/**
 * 検索結果を分析
 * @param {Object} searchResults - 検索結果オブジェクト
 * @param {string} apiKey - Grok APIキー
 * @returns {Promise<Object>} 分析結果
 */
async function analyzeSearchResults(searchResults, apiKey) {
    if (!searchResults || !searchResults.items || searchResults.items.length === 0) {
        throw new Error('検索結果が空です');
    }

    if (!apiKey || apiKey.trim().length === 0) {
        throw new Error('APIキーが設定されていません');
    }

    // 検索結果を分析用テキストに変換
    const items = searchResults.items.slice(0, 5); // 上位5件を使用
    let combinedText = `検索クエリ: "${searchResults.query}"\n\n`;
    combinedText += `検索結果:\n\n`;

    items.forEach((item, index) => {
        combinedText += `${index + 1}. タイトル: ${item.title}\n`;
        combinedText += `   内容: ${item.description}\n\n`;
    });

    // 世論分析のプロンプト - よりシンプルに
    const systemPrompt = 'あなたは世論分析の専門家です。検索結果から世論動向を分析し、JSON形式で返します。必ず有効なJSON形式で応答してください。';

    const userPrompt = `以下の「${searchResults.query}」に関する検索結果を分析してください。

${combinedText}

以下のJSON形式で回答してください:
{
  "sentiment": {
    "positive": 数値,
    "negative": 数値,
    "neutral": 数値,
    "overall": "positive/negative/neutral"
  },
  "topics": ["トピック1", "トピック2", "トピック3"],
  "summary": "要約",
  "keywords": ["キーワード1", "キーワード2", "キーワード3"],
  "trend": "上昇傾向/下降傾向/安定/議論が分かれている"
}

JSON形式のみで回答してください。`;

    const requestData = JSON.stringify({
        model: GROK_MODEL,
        messages: [
            {
                role: 'system',
                content: systemPrompt
            },
            {
                role: 'user',
                content: userPrompt
            }
        ],
        temperature: 0.3,
        max_tokens: 1500
    });

    return new Promise((resolve, reject) => {
        const options = {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
                'Content-Length': Buffer.byteLength(requestData)
            }
        };

        const req = https.request(GROK_API_ENDPOINT, options, (res) => {
            let data = '';

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                try {
                    if (res.statusCode !== 200) {
                        let errorMessage = `API Error: ${res.statusCode}`;
                        try {
                            const errorData = JSON.parse(data);
                            console.error('Grok API Error Response (Search Analysis):', errorData);
                            errorMessage = errorData.error?.message || errorData.message || errorMessage;
                            if (errorData.error?.type) {
                                errorMessage = `${errorData.error.type}: ${errorMessage}`;
                            }
                        } catch (e) {
                            console.error('Error response (raw):', data);
                        }
                        reject(new Error(errorMessage));
                        return;
                    }

                    const response = JSON.parse(data);
                    const content = response.choices[0]?.message?.content;

                    if (!content) {
                        reject(new Error('APIからの応答が空です'));
                        return;
                    }

                    // JSONを抽出（マークダウンのコードブロックを除去）
                    let jsonContent = content.trim();
                    if (jsonContent.startsWith('```json')) {
                        jsonContent = jsonContent.replace(/```json\n?/g, '').replace(/```\n?/g, '');
                    } else if (jsonContent.startsWith('```')) {
                        jsonContent = jsonContent.replace(/```\n?/g, '');
                    }

                    const analysis = JSON.parse(jsonContent);

                    // データ検証
                    if (!analysis.sentiment || !analysis.topics) {
                        reject(new Error('分析結果の形式が不正です'));
                        return;
                    }

                    resolve({
                        sentiment: analysis.sentiment,
                        topics: analysis.topics || [],
                        summary: analysis.summary || '',
                        keywords: analysis.keywords || [],
                        trend: analysis.trend || '不明',
                        timestamp: new Date().toISOString(),
                        originalText: `検索: ${searchResults.query} (${searchResults.totalResults}件)`,
                        searchQuery: searchResults.query,
                        searchResultCount: searchResults.totalResults
                    });

                } catch (error) {
                    reject(new Error(`応答の解析に失敗しました: ${error.message}`));
                }
            });
        });

        req.on('error', (error) => {
            reject(new Error(`API接続エラー: ${error.message}`));
        });

        req.write(requestData);
        req.end();
    });
}

module.exports = {
    analyzeText,
    analyzeSearchResults
};

