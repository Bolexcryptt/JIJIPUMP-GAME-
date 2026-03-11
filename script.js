// Telegram
const tg = window.Telegram.WebApp;
tg.expand();

let playerName = "Player";
let telegramID = null;

if (tg.initDataUnsafe && tg.initDataUnsafe.user) {

const user = tg.initDataUnsafe.user;

telegramID = user.id;

playerName =
user.username ||
(user.first_name + (user.last_name ? " " + user.last_name : ""));

}

// Supabase
const SUPABASE_URL = "https://dmowpxsfjxaczgfpcczl.supabase.co";
const SUPABASE_KEY = "sb_publishable_Jxjf1InUEhemBtZlYBbBKw_ks-KKDIs";

const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// sounds
const tapSound = new Audio("tap.wav");
const bombSound = new Audio("bomb.wav");

// elements
const homeScreen = document.getElementById("home");
const gameScreen = document.getElementById("game");
const leaderboardScreen = document.getElementById("leaderboard");

const startButton = document.getElementById("start-button");
const showLeaderboardBtn = document.getElementById("show-leaderboard");
const backHomeBtn = document.getElementById("back-home");

const scoreEl = document.getElementById("score");
const livesContainer = document.getElementById("lives-container");
const fallingArea = document.getElementById("falling-area");
const leaderList = document.getElementById("leader-list");

const difficultyInputs = document.querySelectorAll('input[name="difficulty"]');

// game state
let score = 0;
let lives = 3;
let difficulty = "easy";
let spawnTimer = null;
let fallInterval = null;

function showScreen(screen){

[homeScreen,gameScreen,leaderboardScreen].forEach(s=>{
s.classList.toggle("hidden",s!==screen);
})

}

// difficulty
function pickDifficulty(){

difficultyInputs.forEach(i=>{
if(i.checked) difficulty = i.value;
})

}

// score
function updateScore(){

scoreEl.textContent = score;

}

// lives
function updateLives(){

livesContainer.innerHTML="";

for(let i=0;i<lives;i++){

const img=document.createElement("img");

img.src="live.png";

livesContainer.appendChild(img);

}

}

// spawn objects
function spawnObject(){

const types=["character","character","character","stone","bomb"];

const type=types[Math.floor(Math.random()*types.length)];

const img=document.createElement("img");

img.className="falling-object";
img.dataset.type=type;
img.src=type+".png";

const size=80;

const areaRect=fallingArea.getBoundingClientRect();

const x=Math.random()*(areaRect.width-size);

img.style.width=size+"px";
img.style.height=size+"px";

img.style.left=x+"px";
img.style.top="-80px";

fallingArea.appendChild(img);

}

// move objects
function advanceObjects(){

const objects=[...fallingArea.children];

objects.forEach(obj=>{

if(!obj.classList.contains("falling-object")) return;

let speed=2;

if(difficulty==="normal") speed=3;
if(difficulty==="hard") speed=5;

let currentTop=parseFloat(obj.style.top);

obj.style.top=currentTop+speed+"px";

if(currentTop>fallingArea.clientHeight){

obj.remove();

}

})

}

// floating score
function showFloatingScore(x,y,points){

const text=document.createElement("div");

text.className="floating-score";

text.innerText="+"+points;

text.style.left=x+"px";
text.style.top=y+"px";

fallingArea.appendChild(text);

setTimeout(()=>{

text.remove();

},800)

}

// click
fallingArea.addEventListener("click",(e)=>{

if(!e.target.classList.contains("falling-object")) return;

const type=e.target.dataset.type;

const rect=e.target.getBoundingClientRect();

const areaRect=fallingArea.getBoundingClientRect();

const x=rect.left-areaRect.left;
const y=rect.top-areaRect.top;

if(type==="character"){

tapSound.currentTime=0;
tapSound.play();

let pts=1;

if(difficulty==="normal") pts=2;
if(difficulty==="hard") pts=3;

score+=pts;

updateScore();

showFloatingScore(x,y,pts);

}else{

bombSound.currentTime=0;
bombSound.play();

lives--;

updateLives();

if(lives<=0){

endGame();

}

}

e.target.remove();

})

// start game
function startGame(){

pickDifficulty();

score=0;
lives=3;

updateScore();
updateLives();

fallingArea.innerHTML="";

showScreen(gameScreen);

let spawnRate=1000;

if(difficulty==="normal") spawnRate=700;
if(difficulty==="hard") spawnRate=400;

spawnTimer=setInterval(spawnObject,spawnRate);

fallInterval=setInterval(advanceObjects,20);

}

// submit score
async function submitScore(){

await supabase
.from("leaderboard")
.insert([
{
name:playerName,
score:score,
telegram_id:telegramID
}
]);

}

async function loadLeaderboard(){

const {data,error}=await supabase
.from("leaderboard")
.select("*")
.order("score",{ascending:false})
.limit(20);

if(error){
console.log(error);
return;
}

leaderList.innerHTML="";

data.forEach((player,index)=>{

const li=document.createElement("li");

let rank = index + 1;
let medal = "";

if(rank === 1) medal = "🥇 ";
else if(rank === 2) medal = "🥈 ";
else if(rank === 3) medal = "🥉 ";

li.textContent =
medal + "#" + rank + "  " + player.name + "  -  " + player.score;

leaderList.appendChild(li);

});

}

// end game
function endGame(){

clearInterval(spawnTimer);
clearInterval(fallInterval);

submitScore();

alert("Game Over! Score: "+score);

fallingArea.innerHTML="";

showScreen(homeScreen);

}

// buttons
startButton.addEventListener("click",startGame);

showLeaderboardBtn.addEventListener("click",()=>{

showScreen(leaderboardScreen);

loadLeaderboard();

})

backHomeBtn.addEventListener("click",()=>{

showScreen(homeScreen);

})

// prevent scroll
fallingArea.addEventListener("touchstart",(e)=>{

e.preventDefault();

})