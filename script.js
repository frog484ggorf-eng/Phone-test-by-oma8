// Основная логика теста с автопереходом, прогресс-баром, анимациями и визуализацией результата

const QUESTIONS = [
  { q: "Сколько часов в день вы приблизительно проводите в телефоне?", a: ["< 1 часа", "1–3 часа", "3–6 часов", "Более 6 часов"], score: [0,1,2,3] },
  { q: "Часто ли вы проверяете телефон без причины (в транспорте, в очереди)?", a: ["Нет", "Иногда", "Часто", "Постоянно"], score: [0,1,2,3] },
  { q: "Замечали ли вы, что телефон мешает общению с близкими?", a: ["Никогда", "Иногда", "Часто", "Очень часто"], score: [0,1,2,3] },
  { q: "Испытываете ли вы беспокойство, если телефон рядом, но нет доступа в интернет?", a: ["Нет", "Редко", "Иногда", "Да"], score: [0,1,2,3] },
  { q: "Просыпаетесь ли вы ночью, чтобы посмотреть телефон?", a: ["Никогда", "Редко", "Иногда", "Часто"], score: [0,1,2,3] },
  { q: "Часто ли вы используете телефон перед сном?", a: ["Нет", "Иногда", "Часто", "Всегда"], score: [0,1,2,3] },
  { q: "Откладываете ли вы важные дела из‑за телефона?", a: ["Нет", "Иногда", "Часто", "Всегда"], score: [0,1,2,3] },
  { q: "Испытываете ли вы чувство вины после долгого использования телефона?", a: ["Нет", "Иногда", "Часто", "Всегда"], score: [0,1,2,3] },
  { q: "Сколько уведомлений в день у вас в среднем?", a: ["<10", "10–50", "50–200", "200+"], score: [0,1,2,3] },
  { q: "Готовы ли вы сократить экранное время при необходимости?", a: ["Да, легко", "Скорее да", "Скорее нет", "Нет"], score: [0,1,2,3] }
];

// State
let current = 0;
const answers = new Array(QUESTIONS.length).fill(null);

const el = id => document.getElementById(id);

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
  renderQuestion(current);
  updateProgress();
  setupControls();
});

function renderQuestion(idx){
  const wrap = el('questionWrap');
  wrap.innerHTML = '';

  const q = QUESTIONS[idx];
  const card = document.createElement('section');
  card.className = 'question';
  card.setAttribute('aria-label', `Вопрос ${idx+1}`);

  const title = document.createElement('h3');
  title.textContent = q.q;
  card.appendChild(title);

  const opts = document.createElement('div');
  opts.className = 'options';

  q.a.forEach((text, i) => {
    const btn = document.createElement('button');
    btn.className = 'option';
    btn.type = 'button';
    btn.tabIndex = 0;
    btn.innerHTML = text;
    btn.addEventListener('click', () => onSelectOption(idx, i));
    // keyboard selection (Enter/Space)
    btn.addEventListener('keydown', (ev) => {
      if(ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); btn.click(); }
    });
    opts.appendChild(btn);
  });

  card.appendChild(opts);
  wrap.appendChild(card);

  // animation: show
  requestAnimationFrame(()=>{
    card.classList.add('show');
    highlightSelected();
  });
}

function highlightSelected(){
  const opts = document.querySelectorAll('.option');
  opts.forEach((btn, i) => {
    if(answers[current] === i) btn.classList.add('selected'); else btn.classList.remove('selected');
  });
}

function onSelectOption(qIdx, optionIdx){
  answers[qIdx] = optionIdx;
  highlightSelected();

  // Авто-переход: после выбора через 450ms переключаемся к следующему
  setTimeout(()=>{
    if(current < QUESTIONS.length - 1){
      current++;
      renderQuestion(current);
      updateProgress();
    } else {
      // завершение теста
      showResult();
    }
  }, 450);
}

function setupControls(){
  el('prevBtn').addEventListener('click', ()=>{
    if(current > 0){ current--; renderQuestion(current); updateProgress(); }
  });
  el('nextBtn').addEventListener('click', ()=>{
    if(current < QUESTIONS.length - 1){ current++; renderQuestion(current); updateProgress(); }
    else showResult();
  });
  el('restartBtn')?.addEventListener('click', restart);
  el('downloadBtn')?.addEventListener('click', downloadResult);
}

function updateProgress(){
  const pct = Math.round((current) / (QUESTIONS.length) * 100);
  el('progressInfo').textContent = `Вопрос ${current+1} из ${QUESTIONS.length}`;
  el('progressFill').style.width = `${pct}%`;
}

function computeScore(){
  let total = 0;
  for(let i=0;i<QUESTIONS.length;i++){
    const sel = answers[i];
    if(sel !== null) total += QUESTIONS[i].score[sel];
    else total += 0; // если не отвечен, считаем 0
  }
  // нормируем в 0..100
  const max = QUESTIONS.length * 3;
  return Math.round((total / max) * 100);
}

function showResult(){
  // прячем тест, показываем результат
  el('quiz').classList.add('hidden');
  const res = el('resultCard');
  res.classList.remove('hidden');
  const score = computeScore();

  // Текстовый вывод
  const summary = el('resultSummary');
  let levelText = '';
  if(score < 35) levelText = 'Низкая степень использования';
  else if(score < 70) levelText = 'Средняя степень использования';
  else levelText = 'Высокая степень использования';

  summary.innerHTML = `<strong>Ваш показатель:</strong> ${score}% — <em>${levelText}</em>.`;

  // Chart.js круговая визуализация (доля "экранного времени" vs "свободное")
  renderChart(score);

  // Шкала с градиентом и стрелкой
  positionScaleArrow(score);

  // Подпись под шкалой
  const cap = el('scaleCaption');
  cap.textContent = getScaleCaption(score);

  // Ссылка скачать результат
  const dl = el('downloadBtn');
  const text = `Результат теста: ${score}% (${levelText})\nОтветы: ${JSON.stringify(answers)}`;
  dl.href = URL.createObjectURL(new Blob([text], {type:'text/plain'}));
}

function renderChart(score){
  const ctx = el('resultChart').getContext('2d');
  // очищаем старую диаграмму, если есть
  if(window._resultChart) window._resultChart.destroy();
  window._resultChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Экранное время', 'Остальное'],
      datasets: [{
        data: [score, 100-score],
        backgroundColor: ['#ef4444', '#0ea5a6'],
        hoverOffset: 6
      }]
    },
    options: {
      cutout: '60%',
      plugins: {
        legend: { display: true, position: 'bottom', labels: { color: '#cbd5e1' } },
        tooltip: { enabled: true }
      }
    }
  });
}

function positionScaleArrow(score){
  const bar = el('scale');
  const arrow = el('scaleArrow');
  // Рассчитываем left в процентах внутри полосы (ограничим от 2% до 98%)
  const left = Math.max(2, Math.min(98, score));
  arrow.style.left = left + '%';

  // Меняем цвет стрелки в зависимости от зоны
  if(score < 35) arrow.style.color = '#065f46'; // green
  else if(score < 70) arrow.style.color = '#b45309'; // amber
  else arrow.style.color = '#7f1d1d'; // red
}

function getScaleCaption(score){
  if(score < 35) return 'Ваше использование в норме — обратите внимание на сохранение баланса.';
  if(score < 70) return 'Средний уровень — подумайте о небольших ограничениях.';
  return 'Высокий уровень использования — рекомендуем цифровой детокс и план действий.';
}

function restart(){
  current = 0;
  for(let i=0;i<answers.length;i++) answers[i] = null;
  el('resultCard').classList.add('hidden');
  el('quiz').classList.remove('hidden');
  renderQuestion(current);
  updateProgress();
  // сброс диаграммы
  if(window._resultChart){ window._resultChart.destroy(); window._resultChart = null; }
}

function downloadResult(ev){
  // Атрибут href уже установлен в showResult (объектный URL)
  // Для безопасности — ничего не делаем здесь
}

// keyboard: перейти следующему при Enter при выборе
document.addEventListener('keydown', (e)=>{
  if(e.key === 'ArrowRight') document.getElementById('nextBtn').click();
  if(e.key === 'ArrowLeft') document.getElementById('prevBtn').click();
});

