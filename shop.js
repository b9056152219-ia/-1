const $ = id => document.getElementById(id);
const dialog = document.querySelector("dialog");
const products = window.catalog || [];
for (const item of products) {
  const age = Date.now() - Date.parse(item.checked);
  if (!(age >= 0 && age < 48 * 3600000)) delete item.stock;
}
const chosen = new Set();
const limit = 12;
let shown = limit;
const normal = value => value.toUpperCase().replace(/[\s-]/g, "");
const series = item => item.model.match(/^(?:GT[ -])?[A-Z]+/)?.[0] || "Другие";
const price = item => item.price ? item.price.toLocaleString("ru-RU") + " ₽" : "Уточнить цену";
const fields = {
  version: "Версия", power: "Мощность, Вт", battery: "Батарея, А·ч", voltage: "Напряжение, В",
  weight: "Масса, кг", load: "Нагрузка, кг", wheels: "Колёса, дюймы", brakes: "Тормоза",
  range: "Запас хода и условия", price: "Цена", stock: "Наличие"
};
function valueOf(item, key) {
  if (key === "price") return price(item);
  return item[key] || "Нет данных";
}
function show(title, content) {
  $("heading").textContent = title;
  $("body").innerHTML = content;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function request(subject) {
  show("Запрос в магазин", '<p>Скопируйте текст и отправьте его в сообщения магазина в VK.</p>' +
    '<textarea rows="4" id="message" aria-label="Текст запроса"></textarea>' +
    '<div class="actions"><button id="copy" class="btn orange">Скопировать запрос</button>' +
    '<a class="btn dark" href="https://vk.ru/33igrushki33" target="_blank" rel="noopener noreferrer">Открыть VK ↗</a></div><p id="feedback" role="status"></p>');
  $("message").value = subject.startsWith("для ") || !subject
    ? "Здравствуйте! Помогите подобрать электровелосипед " + (subject || "для поездок по Коврову") + ". Какие модели есть в наличии и сколько они стоят?"
    : "Здравствуйте! Интересует " + subject + ". Подскажите цену, комплектацию и наличие в Коврове.";
  $("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText($("message").value);
      $("feedback").textContent = "Текст скопирован. Вставьте его в сообщение магазину.";
    } catch {
      $("message").select();
      $("feedback").textContent = "Скопируйте выделенный текст вручную.";
    }
  };
}
function render() {
  const query = normal($("query").value);
  const group = $("group").value;
  const found = products.filter(item => normal(item.model).includes(query) && (!group || group === series(item)));
  const visible = found.slice(0, shown);
  $("count").textContent = "Показано " + visible.length + " из " + found.length;
  $("more").hidden = visible.length >= found.length;
  $("cards").innerHTML = visible.map(item =>
    '<article class="card"><small>' + (item.type || "Модель") + '</small><h3><a href="#model-' + item.slug + '">' + item.model + '</a></h3>' +
    (item.photo ? '<img loading="lazy" width="240" src="' + item.photo + '" alt="' + item.model + '">' : "") +
    '<p>' + price(item) + ' · ' + (item.stock || "Уточнить наличие") + '</p>' +
    '<div class="row"><a class="detail" href="#model-' + item.slug + '">Подробнее →</a>' +
    '<button class="toggle" data-pick="' + item.slug + '" aria-pressed="' + chosen.has(item) + '">' +
    (chosen.has(item) ? "✓ Выбрано" : "+ Сравнить") + '</button></div></article>'
  ).join("") || '<div class="notice"><div><h3>Модель не найдена</h3><p>Проверьте название или сбросьте фильтры.</p></div><button class="btn dark" data-ask="">Запросить подбор</button></div>';
  $("compare").hidden = !chosen.size;
  $("compare").textContent = "Сравнить (" + chosen.size + "/3)";
}
function comparison() {
  const list = Array.from(chosen);
  const headers = list.map(x => '<th scope="col">' + x.model + '<br><button data-pick="' + x.slug + '">Убрать</button></th>').join("");
  const rows = Object.entries(fields).map(([key, label]) => {
    const values = list.map(item => valueOf(item, key));
    const highlight = new Set(values).size > 1 ? "different" : "";
    return '<tr class="' + highlight + '"><th scope="row">' + label + '</th>' + values.map(val => "<td>" + val + "</td>").join("") + "</tr>";
  }).join("");
  show("Сравнение моделей", (list.length === 1 ? "<p>Выберите ещё одну модель в каталоге.</p>" : "") +
    "<table><thead><tr><th>Параметр</th>" + headers + "</tr></thead><tbody>" + rows + "</tbody></table>" +
    '<div class="actions"><button class="btn orange" data-ask="' + list.map(i => i.model).join(", ") + '">Уточнить отличия</button></div>');
}
function openModel() {
  const item = products.find(p => "#model-" + p.slug === location.hash);
  if (!item) {
    if (dialog.open) dialog.close();
    return;
  }
  document.title = item.model + " • 33-igrushki, Ковров";
  const specs = Object.entries(fields).filter(([key]) => item[key] && !["price","stock"].includes(key));
  show(item.model, (item.photo ? '<a href="' + item.photo + '" target="_blank" rel="noopener"><img src="' + item.photo + '" alt="' + item.model + '"></a>' : "") +
    '<h3>' + price(item) + '</h3><p>' + (item.stock || "Уточните наличие и комплектацию в магазине.") + '</p>' +
    (specs.length ? '<table>' + specs.map(([key,label]) => "<tr><th>" + label + "</th><td>" + item[key] + "</td></tr>").join("") + "</table>" : "") +
    '<div class="actions"><button class="btn orange" data-ask="' + item.model + '">Уточнить наличие</button></div>');
}
document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.hasAttribute("data-ask")) request(button.dataset.ask);
  if (button.dataset.pick) {
    const item = products.find(p => p.slug === button.dataset.pick);
    if (chosen.has(item)) chosen.delete(item);
    else if (chosen.size < 3) chosen.add(item);
    else {
      comparison();
      $("heading").textContent = "Уберите одну из трёх моделей";
      return;
    }
    render();
    if (dialog.open) {
      if (chosen.size) comparison();
      else dialog.close();
    } else {
      document.querySelector('[data-pick="' + item.slug + '"]')?.focus({preventScroll:true});
    }
  }
});
const defaultTitle = document.title;
dialog.addEventListener("close", () => {
  document.title = defaultTitle;
  if (location.hash.startsWith("#model-")) history.replaceState(null, "", "#catalog");
});
if (products.length) {
  $("filters").hidden = false;
  const groups = [...new Set(products.map(series))].sort();
  for (const name of groups) $("group").add(new Option("Серия " + name, name));
  const params = new URLSearchParams(location.search);
  $("query").value = params.get("q") || "";
  $("group").value = groups.includes(params.get("series")) ? params.get("series") : "";
  function filter() {
    shown = limit;
    const url = new URL(location.href);
    for (const [key, val] of [["q",$("query").value],["series",$("group").value]]) {
      if (val) url.searchParams.set(key, val);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, "", url.href);
    render();
  }
  $("clear").onclick = () => {
    $("query").value = $("group").value = "";
    filter();
  };
  $("query").oninput = $("group").onchange = filter;
  $("more").onclick = () => { shown += limit; render(); };
  $("compare").onclick = comparison;
  window.addEventListener("hashchange", openModel);
  render();
  openModel();
} else {
  $("cards").innerHTML = '<div class="notice"><div><h3>Каталог обновляется</h3><p>Уже выбрали модель? Уточните цену и наличие в Коврове.</p></div><button data-ask="" class="btn orange">Уточнить наличие ↗</button></div>';
}
