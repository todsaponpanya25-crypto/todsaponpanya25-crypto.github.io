// ===== ตัวช่วยเขียนสัญลักษณ์นิวเคลียร์ เช่น nuc(23, 11, 'Na', '+') ได้ ²³₁₁Na⁺ =====
// ใช้ในไฟล์ข้อมูลข้อสอบ (data/...)
function nuc(mass, z, sym, charge) {
  return '<span class="nuc"><span>' + mass + '</span><span>' + z + '</span></span>' + sym +
    (charge ? '<sup>' + charge + '</sup>' : '');
}

// ===== หน้าทำข้อสอบ =====
// อ่านว่าต้องเปิดชุดไหนจากลิงก์ เช่น exam.html?set=2569-06-1
var setId = new URLSearchParams(location.search).get('set');
var info = window.EXAM_LIST.find(function (e) { return e.id === setId; }) ||
  (window.TOPIC_LIST || []).find(function (e) { return e.id === setId; });

if (!info) {
  document.getElementById('exam-title').textContent = 'ไม่พบข้อสอบชุดนี้';
  document.getElementById('quiz').classList.add('hidden');
  document.getElementById('progress').classList.add('hidden');
} else {
  // โหลดไฟล์ข้อมูลข้อสอบของชุดนั้น แล้วค่อยสร้างหน้า
  var s = document.createElement('script');
  s.src = 'data/' + setId + '.js';
  s.onload = start;
  document.body.appendChild(s);
}

function start() {
  var exam = window.EXAM;
  var questions = exam.questions;
  // ชุดรายเดือนแสดง เดือน ปี รอบ ส่วนชุดตามบทแสดงคำว่า ชุดฝึกตามบท
  var subText = info.month ? info.month + ' ' + info.year + ' · รอบที่ ' + info.round : 'ชุดฝึกตามบท';

  document.title = (info.month ? info.month + ' รอบที่ ' + info.round : info.title) + ' · เคมีพี่ไอซ์';
  document.getElementById('exam-sub').textContent = subText;
  document.getElementById('exam-title').textContent = info.title;

  // ----- สร้างโจทย์ทีละข้อ -----
  var box = document.getElementById('questions');
  questions.forEach(function (q, i) {
    var fs = document.createElement('fieldset');
    fs.className = 'question';
    var html = '<legend><span class="q-no">ข้อ ' + (i + 1) + '</span><span class="q-text">' + q.text + '</span></legend>';
    q.choices.forEach(function (c, k) {
      html += '<label class="choice"><input type="radio" name="q' + i + '" value="' + (k + 1) + '"><span>' + (k + 1) + '. ' + c + '</span></label>';
    });
    fs.innerHTML = html;
    box.appendChild(fs);
  });

  // ----- แถบความคืบหน้า -----
  var form = document.getElementById('quiz');
  function answered() {
    return questions.filter(function (q, i) { return form.querySelector('input[name="q' + i + '"]:checked'); }).length;
  }
  function updateProgress() {
    var n = answered();
    var pct = Math.round(n / questions.length * 100);
    document.getElementById('progress-text').textContent = 'ตอบแล้ว ' + n + ' จาก ' + questions.length + ' ข้อ';
    document.getElementById('progress-pct').textContent = pct + '%';
    document.getElementById('progress-bar').style.width = pct + '%';
  }
  form.addEventListener('change', updateProgress);
  updateProgress();

  // ----- ส่งคำตอบ -----
  var warn = document.getElementById('warn');
  var confirmed = false;
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var left = questions.length - answered();
    // ถ้ายังตอบไม่ครบ เตือนก่อน 1 ครั้ง กดซ้ำจึงส่ง
    if (left > 0 && !confirmed) {
      warn.textContent = 'ยังไม่ได้ตอบ ' + left + ' ข้อ (นับเป็นข้อผิด) กด "ส่งคำตอบ" อีกครั้งเพื่อยืนยัน';
      warn.classList.remove('hidden');
      confirmed = true;
      return;
    }
    showResult();
  });

  function showResult() {
    var score = 0;
    var reviews = document.getElementById('reviews');
    reviews.innerHTML = '';

    questions.forEach(function (q, i) {
      var picked = form.querySelector('input[name="q' + i + '"]:checked');
      var mine = picked ? Number(picked.value) : 0;
      var ok = mine === q.answer;
      if (ok) score++;

      var div = document.createElement('article');
      div.className = 'review' + (ok ? '' : ' is-wrong');
      div.innerHTML =
        '<div class="status">ข้อ ' + (i + 1) + ' · ' + (ok ? 'ถูก ✓' : 'ผิด ✗') + '</div>' +
        '<div>' + q.text + '</div>' +
        '<div class="mine">คำตอบของคุณ: ' + (mine ? mine + '. ' + q.choices[mine - 1] : 'ไม่ได้ตอบ') + '</div>' +
        (ok ? '' : '<div class="right">คำตอบที่ถูก: ' + q.answer + '. ' + q.choices[q.answer - 1] + '</div>') +
        '<div class="explain"><b>อธิบาย:</b> ' + q.explain + '</div>';
      reviews.appendChild(div);
    });

    document.getElementById('result-sub').textContent = subText + ' · ' + info.title;
    document.getElementById('score').innerHTML = score + '<span> / ' + questions.length + '</span>';
    var pct = score / questions.length;
    document.getElementById('score-msg').textContent =
      pct === 1 ? 'เต็ม! เก่งมาก' : pct >= 0.7 ? 'ดีมาก ลองดูเฉลยข้อที่พลาดด้านล่าง' : pct >= 0.5 ? 'ผ่านครึ่งแล้ว อ่านเฉลยแล้วลองใหม่อีกรอบ' : 'ไม่เป็นไร อ่านเฉลยแล้วลองทำใหม่นะ';

    form.classList.add('hidden');
    document.getElementById('progress').classList.add('hidden');
    document.getElementById('result').classList.remove('hidden');
    window.scrollTo(0, 0);
  }

  // ----- ทำอีกครั้ง -----
  document.getElementById('retry').addEventListener('click', function () {
    form.reset();
    confirmed = false;
    warn.classList.add('hidden');
    updateProgress();
    document.getElementById('result').classList.add('hidden');
    form.classList.remove('hidden');
    document.getElementById('progress').classList.remove('hidden');
    window.scrollTo(0, 0);
  });
}
