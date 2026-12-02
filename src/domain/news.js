// weight는 상대 확률입니다. 50, 40, 9, 1이면 각각 해당 퍼센트입니다.
export function pickNews(entries, random = Math.random) {
  const valid = entries.filter(entry => typeof entry.text === 'string' && entry.text.trim() && Number.isFinite(entry.weight) && entry.weight > 0);
  const total = valid.reduce((sum, entry) => sum + entry.weight, 0);
  let draw = random() * total;
  for (const entry of valid) {
    draw -= entry.weight;
    if (draw < 0) return entry.text;
  }
  return valid.at(-1)?.text ?? '환영합니다.';
}
