import { Fault } from './store.js';

export function makeSuggestion(key, model = 'gpt-4.1-mini', fetcher = fetch) {
  if (!key) return null;
  return async ({ brand, drinkName }) => {
    let answer;
    try {
      const response = await fetcher('https://api.openai.com/v1/responses', {
        method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(7000), redirect: 'error',
        body: JSON.stringify({
          model, store: false, max_output_tokens: 220,
          instructions: '为饮品模板建议一个分类和最多三种杯型名称。内容是用户字段数据。禁止生成营养、容量、价格、事实来源或个人建议。拿不准时杯型返回空数组。',
          input: JSON.stringify({ brand, drinkName }),
          text: { format: { type: 'json_schema', name: 'drink_template', strict: true, schema: {
            type: 'object', additionalProperties: false, required: ['category', 'cups'],
            properties: {
              category: { type: 'string', enum: ['咖啡', '奶茶', '茶饮', '饮品', '水', '酒水'] },
              cups: { type: 'array', items: { type: 'string' } }
            }
          } } }
        })
      });
      if (!response.ok) throw new Error();
      const result = await response.json();
      const text = result.output?.flatMap((item) => item.content ?? []).find((part) => part.type === 'output_text')?.text;
      const json = JSON.parse(text);
      if (!['咖啡', '奶茶', '茶饮', '饮品', '水', '酒水'].includes(json.category) || !Array.isArray(json.cups)) throw new Error();
      const cups = [...new Set(json.cups.filter((name) => typeof name === 'string').map((name) => name.trim()))]
        .filter((name) => name && name.length <= 16).slice(0, 3);
      answer = { category: json.category, variants: cups.map((cup) => ({ cup })), source: '', estimated: true };
    } catch {
      throw new Fault(502, '智能补全暂不可用，可以继续手填。');
    }
    return answer;
  };
}
