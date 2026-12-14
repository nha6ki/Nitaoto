// Static Android S09 results. Each record stores a big-endian catalog offset and a score.
const soundSearch = (() => {
  const [ids, entries] = yamIndex;
  function candidates(id, noise = true) {
    const bytes = atob(entries[id][noise ? 4 : 2]);
    const result = [];
    for (let i = 0; i < bytes.length; i += 3) {
      const offset = 256 * bytes.charCodeAt(i) + bytes.charCodeAt(i + 1);
      result.push({id:ids[offset], score:bytes.charCodeAt(i + 2)});
    }
    return result;
  }
  function describe(a,b,noise) {
    const row = entries[a];
    const score = /^s\d\d$/.test(b) ? row[6] : candidates(a,noise).find(x=>x.id===b)?.score;
    if (!Number.isInteger(score)) throw Error('Missing score');
    const time = row[0].map(n=>(n/32000).toFixed(2));
    const range = time.length ? 'Aの'+time.join('〜')+'秒を比較に使用。' : '';
    const note = row[1] ? 'Aは音の変化が少なく、背景音の影響を受けている可能性があります。'
      : row[noise ? 5 : 3] ? '似た特徴の音が多いため、候補を絞り込めませんでした。' : '';
    return {score, message:range+note};
  }
  return {candidates, describe, available:id=>Object.hasOwn(entries,id)};
})();
