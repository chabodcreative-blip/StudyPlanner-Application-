export function initReminders(uid){
  if(localStorage.getItem('sp_notifications_disabled')==='1') return; // user disabled
  if('Notification' in window && Notification.permission === 'default'){ Notification.requestPermission(); }
  // check every 30 sec
  setInterval(()=>checkAll(), 30000);
  setTimeout(()=>checkAll(), 2000);
}
function toast(title, body, type='info'){
  const cont=document.getElementById('toast-container'); if(!cont) return;
  const el=document.createElement('div');
  el.style.cssText=`background:${type==='danger'?'#ef4444':type==='warning'?'#f59e0b':'#111827'};color:white;padding:12px 16px;border-radius:8px;min-width:280px;box-shadow:0 4px 12px rgba(0,0,0,.3);animation:slideIn .3s`;
  el.innerHTML=`<strong>${title}</strong><br><small>${body}</small><span style="float:right;cursor:pointer;margin-left:10px" onclick="this.parentElement.remove()">✕</span>`;
  cont.appendChild(el); setTimeout(()=>el.remove(),6000);
}
export function showNotification(title, body, type='info', opts=null){
  if(localStorage.getItem('sp_notifications_disabled')==='1' && type!=='info' && title!=='Disabled'){ /* allow Disabled toast */ } // but still allow info toasts for Enable/Disable feedback
  if(localStorage.getItem('sp_notifications_disabled')==='1' && title!=='Disabled' && title!=='Enabled' && title!=='Test'){ return; }
  if('Notification' in window && Notification.permission==='granted'){
    try{ new Notification(title,{body}); }catch(e){}
  }
  toast(title,body,type);
}
function checkAll(){
  if(localStorage.getItem('sp_notifications_disabled')==='1') return;
  const today=new Date().toISOString().split('T')[0];
  const now=new Date();
  // tasks
  const tasks = window._appData?.tasks||[];
  tasks.forEach(t=>{
    if(t.dueDate===today && !t.completed && !localStorage.getItem('n_task_'+t.id+'_'+today)){
      showNotification('📝 Task Due Today', t.title, 'warning');
      localStorage.setItem('n_task_'+t.id+'_'+today,'1');
    }
  });
  const assigns = window._appData?.assignments||[];
  assigns.forEach(a=>{
    if(!a.dueDate) return;
    const diff=Math.ceil((new Date(a.dueDate)-now)/(1000*60*60*24));
    if(diff===1 && !localStorage.getItem('n_as1_'+a.id+'_'+today)){ showNotification('📚 Assignment Tomorrow', a.title+' due tomorrow!','warning'); localStorage.setItem('n_as1_'+a.id+'_'+today,'1'); }
    if(diff===0 && !localStorage.getItem('n_as0_'+a.id+'_'+today)){ showNotification('🚨 Assignment Due Today!', a.title+' is due TODAY!','danger'); localStorage.setItem('n_as0_'+a.id+'_'+today,'1'); }
  });
  const quizzes = window._appData?.quizzes||[];
  const exams = window._appData?.exams||[];
  [...quizzes,...exams].forEach(item=>{
    if(!item.date) return;
    const diff=Math.ceil((new Date(item.date)-now)/(1000*60*60*24));
    if(diff===1 && !localStorage.getItem('n_ex1_'+item.id+'_'+today)){
      const isQuiz=quizzes.includes(item);
      showNotification(`📅 ${isQuiz?'Quiz':'Exam'} Tomorrow`, `${item.title} tomorrow ${item.time||''}`, 'warning');
      localStorage.setItem('n_ex1_'+item.id+'_'+today,'1');
    }
  });
}
