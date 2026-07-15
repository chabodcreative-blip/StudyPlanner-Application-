import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";
import { collection, query, where, onSnapshot } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

let weeklyChart = null; let courseChart = null;

onAuthStateChanged(auth, (user) => {
  if (!user) return window.location.href = 'login.html';
  document.getElementById('username').textContent = user.displayName || 'User';
  loadAnalytics(user.uid);
});

document.getElementById('logoutBtn').addEventListener('click', () => signOut(auth).then(()=>window.location.href='login.html'));

function loadAnalytics(userId) {
  const sessionsQuery = query(collection(db, "sessions"), where("userId", "==", userId));
  const coursesQuery = query(collection(db, "courses"), where("userId", "==", userId));
  const tasksQuery = query(collection(db, "tasks"), where("userId", "==", userId));
  const assignsQuery = query(collection(db, "assignments"), where("userId", "==", userId));
  const quizzesQuery = query(collection(db, "quizzes"), where("userId", "==", userId));
  const examsQuery = query(collection(db, "exams"), where("userId", "==", userId));

  onSnapshot(sessionsQuery, (snap) => {
    const sessions = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    onSnapshot(coursesQuery, (coursesSnap) => {
      const courses = coursesSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      calculateStats(sessions);
      drawWeeklyChart(sessions);
      drawCourseChart(sessions, courses);
    });
  });

  // Load completion stats for progress overview
  onSnapshot(tasksQuery, s=>{ const arr=s.docs.map(d=>d.data()); const done=arr.filter(x=>x.completed).length; const el=document.getElementById('analyticsTasks'); if(el) el.textContent=`${done}/${arr.length} tasks done`; });
  onSnapshot(assignsQuery, s=>{ const arr=s.docs.map(d=>d.data()); const done=arr.filter(x=>x.completed).length; const el=document.getElementById('analyticsAssignments'); if(el) el.textContent=`${done}/${arr.length} assignments done`; });
  onSnapshot(quizzesQuery, s=>{ const arr=s.docs.map(d=>d.data()); const done=arr.filter(x=>x.completed).length; const el=document.getElementById('analyticsQuizzes'); if(el) el.textContent=`${done}/${arr.length} quizzes done`; });
  onSnapshot(examsQuery, s=>{ const arr=s.docs.map(d=>d.data()); const done=arr.filter(x=>x.completed).length; const el=document.getElementById('analyticsExams'); if(el) el.textContent=`${done}/${arr.length} exams done`; });
}

function calculateStats(sessions) {
  const totalMinutes = sessions.reduce((sum, s) => sum + (s.duration||0), 0);
  document.getElementById('totalHours').textContent = `${(totalMinutes/60).toFixed(1)}h`;
  const weekAgo = new Date(Date.now() - 7*24*60*60*1000);
  const weekMinutes = sessions.filter(s => s.date && new Date(s.date) >= weekAgo).reduce((sum,s)=>sum+(s.duration||0),0);
  document.getElementById('weekHours').textContent = `${(weekMinutes/60).toFixed(1)}h`;

  const dates = [...new Set(sessions.map(s=>s.date))].filter(Boolean).sort();
  // Current streak - same logic as dashboard
  const dateSet = new Set(dates);
  let currentStreak=0;
  let check=new Date(); check.setHours(0,0,0,0);
  // If today not studied, check yesterday to keep streak alive for analytics (grace)
  let startOffset = dateSet.has(check.toISOString().split('T')[0]) ? 0 : 1;
  if(startOffset===1){
    const yesterday=new Date(check); yesterday.setDate(yesterday.getDate()-1);
    if(!dateSet.has(yesterday.toISOString().split('T')[0])){ currentStreak=0; }
    else { check=yesterday; }
  }
  for(let i=0;i<365;i++){
    const ds=check.toISOString().split('T')[0];
    if(dateSet.has(ds)){ currentStreak++; check.setDate(check.getDate()-1); } else break;
  }
  document.getElementById('currentStreak').textContent = `${currentStreak} days`;

  // Longest streak
  let longest=0, cur=0;
  let sortedDates = [...dateSet].sort();
  for(let i=0;i<sortedDates.length;i++){
    if(i===0){ cur=1; } else {
      const prev=new Date(sortedDates[i-1]); const curr=new Date(sortedDates[i]);
      const diff=(curr-prev)/(1000*60*60*24);
      if(diff===1) cur++; else cur=1;
    }
    if(cur>longest) longest=cur;
  }
  document.getElementById('longestStreak').textContent = `${longest} days`;
}

function drawWeeklyChart(sessions){
  const ctx=document.getElementById('weeklyChart'); if(!ctx) return;
  const labels=[]; const data=[];
  for(let i=6;i>=0;i--){const d=new Date(); d.setDate(d.getDate()-i); const ds=d.toISOString().split('T')[0]; labels.push(d.toLocaleDateString('en-US',{weekday:'short'})); const m=sessions.filter(s=>s.date===ds).reduce((a,b)=>a+(b.duration||0),0); data.push((m/60).toFixed(1));}
  if(weeklyChart) weeklyChart.destroy();
  weeklyChart=new Chart(ctx,{type:'bar',data:{labels,datasets:[{label:'Hours Studied',data,backgroundColor:'#3b82f6',borderRadius:6}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,title:{display:true,text:'Hours'}}}}});
}

function drawCourseChart(sessions,courses){
  const ctx=document.getElementById('courseChart'); if(!ctx) return;
  const map={};
  sessions.forEach(s=>{map[s.courseId]=(map[s.courseId]||0)+(s.duration||0);});
  const labels=[],data=[],colors=[];
  Object.keys(map).forEach(id=>{const c=courses.find(x=>x.id===id); if(c){labels.push(c.code); data.push((map[id]/60).toFixed(1)); colors.push(c.color||'#3b82f6');} else {labels.push('General'); data.push((map[id]/60).toFixed(1)); colors.push('#9ca3af');}});
  if(!labels.length){ labels.push('No data'); data.push(1); colors.push('#e5e7eb'); }
  if(courseChart) courseChart.destroy();
  courseChart=new Chart(ctx,{type:'doughnut',data:{labels,datasets:[{data,backgroundColor:colors,borderWidth:0}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom'},tooltip:{callbacks:{label:(c)=>`${c.label}: ${c.parsed}h`}}}}});
}
