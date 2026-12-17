(() => {
  const one = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const bookmarks = all("[data-save]");
  const key = "telamundo-guias-v1";
  let saved = new Set();
  try {
    const ids = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(ids)) saved = new Set(ids);
  } catch {}
  function refresh() {
    one("#count").textContent = saved.size;
    for (const b of bookmarks) {
      const on = saved.has(b.dataset.save);
      b.hidden = false;
      b.setAttribute("aria-pressed", on);
      b.setAttribute("aria-label", on ? "Remover dos salvos" : "Salvar guia");
      if (b.querySelector("span")) b.querySelector("span").textContent = on ? "Salvo" : "Salvar";
    }
  }
  const cards = all(".card");
  const filters = all("#filters button");
  const games = all(".games a").map(a => a.textContent.trim());
  function filter(label, scroll = false) {
    if (!cards.length) return;
    const isGame = games.includes(label);
    for (const b of filters) b.setAttribute("aria-pressed", b.textContent === label);
    for (const c of cards) {
      c.hidden = !(label === "Todos" || c.dataset.cat === label || (isGame && c.dataset.game === label)
        || (label === "Salvos" && saved.has(c.dataset.key)));
    }
    one("#shelf").textContent = label === "Salvos" ? "Guias salvos" : isGame ? label : "Todos os guias";
    one("#empty").hidden = cards.some(c => !c.hidden);
    if (scroll) one("#guias").scrollIntoView();
  }
  function route() {
    const hash = location.hash;
    const game = /^#jogo-([012])$/.exec(hash);
    if (game || hash === "#salvos") filter(game ? games[+game[1]] : "Salvos", true);
    else if (hash === "#guias" || !hash) filter("Todos");
  }
  for (const b of bookmarks) b.onclick = () => {
    const id = b.dataset.save;
    if (saved.has(id)) saved.delete(id); else saved.add(id);
    try {localStorage.setItem(key, JSON.stringify([...saved]));} catch {}
    refresh();
    if (location.hash === "#salvos") filter("Salvos");
  };
  for (const b of filters) b.onclick = () => {
    history.replaceState(null, "", location.pathname + location.search);
    filter(b.textContent);
  };
  one(".actions").hidden = false;
  if (cards.length) {
    one("#filters").hidden = false;
    addEventListener("hashchange", route);
    for (const a of all(".games a,#library")) a.addEventListener("click", () => {
      if (location.hash === a.hash) route();
    });
    filter("Todos");
    route();
  }
  refresh();
  const dialog = one("dialog"), results = one("#results"), input = one("dialog input");
  let index;
  const fold = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  function lookup() {
    const query = fold(input.value.trim());
    results.replaceChildren();
    if (!index) return;
    for (const [slug, game, title] of index) {
      if (!fold(game + " " + title).includes(query)) continue;
      const link = document.createElement("a");
      link.href = "/" + slug + ".html";
      link.textContent = title;
      results.append(link);
    }
    if (!results.children.length) results.textContent = "Nenhum guia encontrado. Tente outro assunto.";
  }
  one("#find").onclick = async () => {
    dialog.showModal();
    input.value = "";
    input.focus();
    try {
      if (!index) index = await (await fetch("/catalogo.json")).json();
      lookup();
    } catch {results.textContent = "Não foi possível abrir a busca. Os guias estão na página inicial.";}
  };
  input.addEventListener("input", lookup);
  one("#close").onclick = () => dialog.close();
})();
