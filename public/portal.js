const $ = (id) => document.getElementById(id);

async function api(url, method = 'GET', body) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body)
  });
  if (res.status === 401) return location.href = 'login.html';
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

async function load() {
  const list = await api('/api/appointments');
  $('list').replaceChildren(...list.map((a) => {
    const li = document.createElement('li');
    li.textContent = `${a.token}: ${a.name}, ${a.date} at ${a.time || 'walk-in'} (${a.status}) `;
    if (a.status === 'booked') {
      const button = document.createElement('button');
      button.textContent = 'Cancel';
      button.onclick = async () => {
        await api('/api/appointments/' + a.id, 'DELETE');
        load();
      };
      li.append(button);
        const move = document.createElement('button');
        move.textContent = 'Reschedule';
        move.onclick = async () => {
        try {
            await api('/api/appointments/' + a.id, 'PUT',
            Object.fromEntries(new FormData($('book'))));
            load();
        } catch (err) {
            alert(err.message);
        }
};
li.append(move);
    }
    return li;
  }));
}

$('logout').addEventListener('click', async () => {
  await api('/api/customers/logout', 'POST');
  location.href = 'index.html';
});

function formatWait(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} hr ${m} min` : `${m} min`;
}

async function loadLive() {
  const queue = await api('/api/appointments/live');
  $('live').replaceChildren(...queue.map((q) => {
    const p = document.createElement('p');
    if (q.status === 'serving') {
      p.textContent = `${q.token}: It's your turn!`;
    } else {
      const near = q.ahead <= 2 && q.wait <= 15 ? ' Your turn is near!' : '';
      p.textContent = `${q.token}: now serving ${q.serving || 'none'}, ` +
        `${q.ahead} ahead of you, estimated wait ${formatWait(q.wait)}.${near}`;
    }
    return p;
  }));
}

setInterval(() => { load(); loadLive(); }, 5000);

async function start() {
  const user = await api('/api/customers/me');
  $('welcome').textContent = `Welcome ${user.name}, your ID is ${user.customer_code}`;
  const departments = await api('/api/appointments/departments');
  $('counter').replaceChildren(...departments.map((d) => new Option(d.name, d.counter_no)));
  load();
  loadLive();
}

$('book').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/appointments', 'POST', Object.fromEntries(new FormData(e.target)));
    load();
  } catch (err) {
    alert(err.message);
  }
});

start();