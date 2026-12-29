const $ = (id) => document.getElementById(id);

async function api(url, method = 'GET', body) {
  const res = await fetch('/api/staff' + url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

async function load() {
  const queue = await api('/queue');
  $('login').hidden = true;
  $('panel').hidden = false;
  $('list').replaceChildren(...queue.map((a) => {
    const li = document.createElement('li');
    li.textContent = `${a.token} ${a.name} ${a.time || ''} (${a.status}${a.late ? ', late' : ''}) `;
    if (a.status === 'booked') {
      const button = document.createElement('button');
      button.textContent = 'Check in';
      button.onclick = async () => {
        await api('/checkin/' + a.id, 'POST');
        load();
      };
      li.append(button);
    }
    return li;
  }));
}

function onSubmit(id, url, after) {
  $(id).addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const data = await api(url, 'POST', Object.fromEntries(new FormData(e.target)));
      e.target.reset();
      if (after) after(data);
      load();
    } catch (err) {
      alert(err.message);
    }
  });
}

onSubmit('login', '/login');
onSubmit('add', '/add', (d) => alert(`Token ${d.token}, customer ID ${d.code}`));
$('next').onclick = async () => {
  await api('/next', 'POST');
  load();
};
load().catch(() => {});

setInterval(() => {
  if (!$('panel').hidden) load();
}, 5000);

$('logout').onclick = async () => {
  await api('/logout', 'POST');
  location.reload();
};