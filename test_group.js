const messages = [
  { role: 'user', content: 'hola', id: 1 },
  { role: 'assistant', content: 'resp 1', id: 2 },
  { role: 'user', content: 'hola', id: 3 },
  { role: 'assistant', content: 'resp 2', id: 4 }
];
const grouped = [];
let currentGroup = null;

for (let i = 0; i < messages.length; i++) {
  const m = messages[i]
  if (m.role === 'user') {
    if (currentGroup && currentGroup.userMsg?.content === m.content) {
    } else {
      currentGroup = { userMsg: m, assistantMsgs: [] }
      grouped.push(currentGroup)
    }
  } else if (m.role === 'assistant') {
    if (currentGroup) {
      currentGroup.assistantMsgs.push({ m, originalIdx: i })
    }
  }
}
console.log(JSON.stringify(grouped, null, 2));
