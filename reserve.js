const form=document.querySelector('#requestForm');const result=document.querySelector('#result');const textBox=document.querySelector('#requestText');const toast=document.querySelector('#reserveToast');
const today=new Date();today.setDate(today.getDate()+1);form.elements.date.min=today.toISOString().slice(0,10);
function makeText(){const d=Object.fromEntries(new FormData(form));return `[소유누아 예약 요청]\n성함: ${d.name}\nInstagram: ${d.instagram}\n희망 일정: ${d.date} ${d.time}\n희망 시술: ${d.service}\n남기실 말씀: ${d.memo||'없음'}\n\n예약 가능 여부와 예약금 안내 부탁드립니다.`}
async function copy(text){try{await navigator.clipboard.writeText(text);toast.textContent='예약 내용을 복사했습니다';toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),1600);return true}catch{return false}}
form.onsubmit=async e=>{e.preventDefault();const text=makeText();textBox.textContent=text;result.classList.add('open');await copy(text);result.scrollIntoView({behavior:'smooth'})};
document.querySelector('#copyAgain').onclick=()=>copy(textBox.textContent);
