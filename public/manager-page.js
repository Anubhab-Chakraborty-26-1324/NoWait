const $ = (id) => document.getElementById(id);

async function api(url, method = 'GET', body) {
  const res = await fetch('/api/manager' + url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

async function load() {
  const departments = await api('/departments');
  $('login').hidden = true;
  $('panel').hidden = false;
  $('list').replaceChildren(...departments.map((d) => {
    const li = document.createElement('li');
    li.textContent = `C${d.counter_no} ${d.name}, ${d.slot_minutes} min, staff ${d.staff_code} `;
    const button = document.createElement('button');
    button.textContent = 'Remove';
    button.onclick = async () => {
      await api('/departments/' + d.counter_no, 'DELETE');
      load();
    };
    li.append(button);
    const change = document.createElement('button');
change.textContent = 'Change password';
change.onclick = async () => {
  const password = prompt(`New password for ${d.staff_code} (8+ characters)`);
  if (!password) return;
  try {
    await api(`/departments/${d.counter_no}/password`, 'PUT', { password });
    alert('Password changed');
  } catch (err) {
    alert(err.message);
  }
};
li.append(change);
    return li;
  }));
}

function onSubmit(id, url) {
  $(id).addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api(url, 'POST', Object.fromEntries(new FormData(e.target)));
      e.target.reset();
      load();
    } catch (err) {
      alert(err.message);
    }
  });
}

onSubmit('login', '/login');
onSubmit('add', '/departments');
load().catch(() => {});

$('logout').onclick = async () => {
  await api('/logout', 'POST');
  location.reload();
};