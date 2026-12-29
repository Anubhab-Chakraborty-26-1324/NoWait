(() => {
  const links = [
    ['index.html', 'Home'],
    ['register.html', 'New user'],
    ['login.html', 'Existing user'],
    ['staff.html', 'Staff'],
    ['manager.html', 'Manager']
  ];
  const page = location.pathname.slice(1) || 'index.html';

  const main = document.createElement('main');
  main.append(...document.body.childNodes);

  const top = document.createElement('header');
  top.className = 'topbar';
  top.innerHTML = '<b> NoWait</b><span></span>';

  const side = document.createElement('nav');
  side.className = 'sidebar';
  side.innerHTML = links.map(([url, text]) =>
    `<a href="${url}" class="${url === page ? 'active' : ''}">${text}</a>`).join('');
  const logo = document.createElement('img');
  logo.src = 'logo.png';
  logo.alt = 'Logo';
  logo.className = 'logo';
  side.prepend(logo);

  const layout = document.createElement('div');
  layout.className = 'layout';
  layout.append(side, main);
  document.body.append(top, layout);

  const clock = top.querySelector('span');
  const showTime = () => {
    clock.textContent = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    });
  };
  showTime();
  setInterval(showTime, 1000);
})();