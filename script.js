const startScreen = document.getElementById('start-screen');
const quizScreen = document.getElementById('quiz-screen');
const resultScreen = document.getElementById('result-screen');

const startBtn = document.getElementById('start-btn');
const nextBtn = document.getElementById('next-btn');
const restartBtn = document.getElementById('restart-btn');

const questionCounter = document.getElementById('question-counter');
const questionText = document.getElementById('question-text');
const answerButtons = document.getElementById('answer-buttons');

const timerText = document.getElementById('timer-text');
const timerProgressCircle = document.querySelector('.timer-progress');

const scoreText = document.getElementById('score-text');
const scoreMessage = document.getElementById('score-message');
const loader = document.getElementById('loader');

let questions = [];
let currentQuestionIndex = 0;
let score = 0;
let timerInterval;
const TIMER_TOTAL = 15;
let timerPaused = false;

// Fetch questions from Open Trivia DB with user-selected options
async function fetchQuestions() {
    const category = document.getElementById('category').value;
    const difficulty = document.getElementById('difficulty').value;
    const amount = document.getElementById('amount').value;

    let url = `https://opentdb.com/api.php?amount=${amount}&type=multiple&encode=url3986`;
    if (category !== 'any') url += `&category=${category}`;
    if (difficulty !== 'any') url += `&difficulty=${difficulty}`;

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const data = await response.json();
        if(data.response_code !== 0) throw new Error("No questions available for selected settings");

        questions = data.results.map(q => ({
            question: decodeURIComponent(q.question),
            answers: shuffleArray([...q.incorrect_answers.map(a => decodeURIComponent(a)), decodeURIComponent(q.correct_answer)]),
            correct: decodeURIComponent(q.correct_answer)
        }));
    } catch (error) {
        questionText.innerText = "Failed to load questions. Please try again later.";
        console.error("Error fetching questions:", error);
        questions = [];
    }
}

// Utility to shuffle answers array randomly
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

function updateTimerCircle(percent) {
    const radius = 45;
    const circumference = 2 * Math.PI * radius;
    timerProgressCircle.style.strokeDasharray = `${circumference} ${circumference}`;
    timerProgressCircle.style.strokeDashoffset = `${circumference - percent * circumference}`;
}

function startTimer() {
    let timeLeft = TIMER_TOTAL;
    timerText.innerText = timeLeft;
    updateTimerCircle(1);

    clearInterval(timerInterval);
    timerPaused = false;

    timerInterval = setInterval(() => {
        if (!timerPaused) {
            timeLeft--;
            let percent = timeLeft / TIMER_TOTAL;
            updateTimerCircle(percent);
            timerText.innerText = timeLeft > 0 ? timeLeft : 0;
            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                handleTimeOut();
            }
        }
    }, 1000);
}

startBtn.addEventListener('click', async () => {
    startBtn.classList.add('hidden');
    loader.classList.remove('hidden');
    await fetchQuestions();

    if(questions.length === 0) {
        startScreen.innerHTML = `
            <h2 class="text-2xl font-bold text-red-500">Error!</h2>
            <p class="text-gray-300 my-4">Could not fetch quiz questions. Please check your internet connection and try again.</p>
            <button onclick="location.reload()" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg">Reload</button>
        `;
        return;
    }

    loader.classList.add('hidden');
    startScreen.classList.add('hidden');
    quizScreen.classList.remove('hidden');
    currentQuestionIndex = 0;
    score = 0;
    showQuestion();
});

function showQuestion() {
    resetState();
    const currentQuestion = questions[currentQuestionIndex];
    questionCounter.innerText = `Question ${currentQuestionIndex + 1} / ${questions.length}`;
    questionText.innerText = currentQuestion.question;

    currentQuestion.answers.forEach(answer => {
        const button = document.createElement('button');
        button.innerText = answer;
        button.classList.add('answer-btn', 'w-full', 'bg-gray-700', 'p-4', 'rounded-lg', 'text-left', 'hover:bg-gray-600', 'border-2', 'border-transparent');
        button.addEventListener('click', selectAnswer);
        answerButtons.appendChild(button);
    });

    startTimer();
}

function resetState() {
    nextBtn.classList.add('hidden');
    while (answerButtons.firstChild) {
        answerButtons.removeChild(answerButtons.firstChild);
    }
    clearInterval(timerInterval);
}

function handleTimeOut() {
    Array.from(answerButtons.children).forEach(button => {
        if (button.innerText === questions[currentQuestionIndex].correct) {
            button.classList.add('correct');
        }
        button.classList.add('disabled');
    });
    nextBtn.classList.remove('hidden');
}

function selectAnswer(e) {
    const selectedBtn = e.target;
    Array.from(answerButtons.children).forEach(btn => btn.classList.remove('selected'));

    selectedBtn.classList.add('selected');

    const isCorrect = selectedBtn.innerText === questions[currentQuestionIndex].correct;

    if (isCorrect) {
        score++;
        selectedBtn.classList.add('correct');
    } else {
        selectedBtn.classList.add('incorrect');
    }

    Array.from(answerButtons.children).forEach(button => {
        if (button.innerText === questions[currentQuestionIndex].correct) {
            button.classList.add('correct');
        }
        button.classList.add('disabled');
    });

    nextBtn.classList.remove('hidden');

    // Pause timer but do NOT stop it
    timerPaused = true;
}

nextBtn.addEventListener('click', () => {
    currentQuestionIndex++;
    if (currentQuestionIndex < questions.length) {
        showQuestion();
    } else {
        showResults();
    }
});

function showResults() {
    quizScreen.classList.add('hidden');
    resultScreen.classList.remove('hidden');
    scoreText.innerText = `${score} / ${questions.length}`;

    let message = '';
    const percentage = (score / questions.length) * 100;
    if (percentage === 100) {
        message = "Perfect Score! You're a trivia master!";
    } else if (percentage >= 70) {
        message = "Great job! You really know your stuff.";
    } else if (percentage >= 40) {
        message = "Good effort! A little more practice and you'll be an expert.";
    } else {
        message = "Keep learning and try again. You can do it!";
    }
    scoreMessage.innerText = message;
}

restartBtn.addEventListener('click', () => {
    resultScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
    startBtn.classList.remove('hidden');
});
