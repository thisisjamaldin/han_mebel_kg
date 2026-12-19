export async function generate(key, parts) {
  if (!key || typeof key !== 'string') throw new Error('Enter your Gemini API key in Settings.');
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
    method:'POST', headers:{'content-type':'application/json','x-goog-api-key':key},
    body:JSON.stringify({contents:[{role:'user',parts}],generationConfig:{maxOutputTokens:900,temperature:0.5}}),
    signal:AbortSignal.timeout(90000)
  });
  if (!response.ok) throw new Error('Gemini request failed (' + response.status + '). Check key, model availability and quota.');
  const data = await response.json();
  const result = data.candidates?.[0]?.content?.parts?.map(p=>p.text || '').join('').trim();
  if (!result) throw new Error('Gemini returned no text. Try a different media file or prompt.');
  return result;
}
