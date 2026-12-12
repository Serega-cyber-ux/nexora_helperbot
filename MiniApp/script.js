
/* =====================================================
   LEVEL UP — PERSONAL PROGRESS SYSTEM

   Main JavaScript file

   Modules:
   1. Configuration
   2. Achievements Configuration
   3. Application Data
   4. Helper Functions
   5. Data Storage
   6. XP & Level System
   7. Daily Streak System
   8. Task Management
   9. Achievements System
   10. Daily Progress
   11. Statistics
   12. Profile Management
   13. Navigation
   14. Modal Events
   15. Filter Events
   16. Notifications
   17. Settings Events
   18. Task Events
   19. Telegram Integration
   20. Application Rendering
   21. Initialization
===================================================== */


/* =====================================================
   1. CONFIGURATION
===================================================== */

const CONFIG = {
    storageKey: "levelUpData",

    defaultName: "Гравець",

    defaultAvatar: "images/avatar.png",

    maxTaskXP: 500,

    minTaskXP: 1,

    avatarMaxSize: 1024 * 1024,

    categories: [
        "Навчання",
        "Фінанси",
        "Дисципліна",
        "Особистий розвиток",
        "Інше"
    ]
};


/* =====================================================
   2. ACHIEVEMENTS CONFIGURATION
===================================================== */

const ACHIEVEMENTS = [
    {
        id: "first_task",
        title: "Перший крок",
        description: "Виконай своє перше завдання.",
        icon: "🎯",
        requirement: 1,
        type: "tasks"
    },
    {
        id: "productive",
        title: "Продуктивність",
        description: "Виконай 5 завдань.",
        icon: "⚡",
        requirement: 5,
        type: "tasks"
    },
    {
        id: "persistent",
        title: "Наполегливість",
        description: "Виконай 20 завдань.",
        icon: "🏆",
        requirement: 20,
        type: "tasks"
    },
    {
        id: "new_level",
        title: "Новий рівень",
        description: "Досягни другого рівня.",
        icon: "⬆️",
        requirement: 2,
        type: "level"
    },
    {
        id: "discipline_master",
        title: "Майстер дисципліни",
        description: "Досягни серії 7 днів.",
        icon: "🔥",
        requirement: 7,
        type: "streak"
    }
];


/* =====================================================
   3. APPLICATION DATA
===================================================== */

/*
    Усі дані застосунку зберігаються
    в одному об'єкті state.

    totalXP зберігається окремо від завдань.
    Це дозволяє не втрачати досвід після видалення завдань.
*/

let state = createDefaultData();


function createDefaultData() {
    return {
        name: CONFIG.defaultName,

        avatar: CONFIG.defaultAvatar,

        createdAt: new Date().toISOString(),

        totalXP: 0,

        tasks: [],

        unlockedAchievements: {},

        activityHistory: {},

        currentStreak: 0,

        longestStreak: 0,

        lastActivityDate: null
    };
}


/* =====================================================
   4. HELPER FUNCTIONS
===================================================== */

// Отримання HTML-елемента за ID.
function getElement(id) {
    return document.getElementById(id);
}


// Безпечне створення текстового елемента.
function createTextElement(tag, className, text) {
    const element = document.createElement(tag);

    element.className = className;

    element.textContent = text;

    return element;
}


// Генерація унікального ID.
function generateId() {
    if (crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}


// Форматування дати.
function formatDate(date) {
    return new Date(date).toLocaleDateString("uk-UA", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}


// Отримання дати у форматі YYYY-MM-DD.
function getDateKey(date = new Date()) {
    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, "0");

    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


// Перетворення ключа дати на локальну дату.
function parseDateKey(dateKey) {
    const [year, month, day] = dateKey.split("-").map(Number);

    return new Date(year, month - 1, day);
}


// Кількість календарних днів між датами.
function getDaysDifference(firstDate, secondDate) {
    const first = parseDateKey(firstDate);

    const second = parseDateKey(secondDate);

    const difference = second.getTime() - first.getTime();

    return Math.round(difference / 86400000);
}


/* =====================================================
   5. DATA STORAGE
===================================================== */

/*
    saveData() — зберігає дані.
    loadData() — відновлює дані.
    resetData() — скидає прогрес.
*/


function saveData() {
    try {
        localStorage.setItem(
            CONFIG.storageKey,
            JSON.stringify(state)
        );

        return true;

    } catch (error) {
        console.error("Помилка збереження даних:", error);

        showToast("Не вдалося зберегти дані.");

        return false;
    }
}


function loadData() {
    try {
        const savedData = localStorage.getItem(CONFIG.storageKey);

        if (!savedData) {
            state = createDefaultData();

            return;
        }

        const parsedData = JSON.parse(savedData);

        // Перевіряємо основну структуру даних.
        if (
            !parsedData ||
            typeof parsedData !== "object" ||
            !Array.isArray(parsedData.tasks)
        ) {
            throw new Error("Некоректна структура даних.");
        }

        const defaults = createDefaultData();

        // Перевіряємо та відновлюємо список завдань.
        const validTasks = parsedData.tasks.filter(task => {
            return (
                task &&
                typeof task.id === "string" &&
                typeof task.title === "string" &&
                typeof task.reward === "number" &&
                Number.isFinite(task.reward) &&
                typeof task.completed === "boolean"
            );
        });

        /*
            Міграція старих даних.

            Якщо totalXP ще не існує,
            обчислюємо його з виконаних завдань.
        */

        const calculatedOldXP = validTasks.reduce((sum, task) => {
            return sum + (
                task.completed ? task.reward : 0
            );
        }, 0);

        const savedXP = Number(parsedData.totalXP);

        const totalXP = Number.isFinite(savedXP) && savedXP >= 0
            ? savedXP
            : calculatedOldXP;

        // Відновлюємо дані профілю та прогресу.
        state = {
            ...defaults,

            ...parsedData,

            name: typeof parsedData.name === "string"
                ? parsedData.name
                : defaults.name,

            avatar: typeof parsedData.avatar === "string"
                ? parsedData.avatar
                : defaults.avatar,

            totalXP,

            tasks: validTasks,

            unlockedAchievements:
                parsedData.unlockedAchievements &&
                typeof parsedData.unlockedAchievements === "object" &&
                !Array.isArray(parsedData.unlockedAchievements)
                    ? parsedData.unlockedAchievements
                    : {},

            activityHistory:
                parsedData.activityHistory &&
                typeof parsedData.activityHistory === "object" &&
                !Array.isArray(parsedData.activityHistory)
                    ? parsedData.activityHistory
                    : {},

            currentStreak:
                Number.isInteger(parsedData.currentStreak)
                    ? Math.max(0, parsedData.currentStreak)
                    : 0,

            longestStreak:
                Number.isInteger(parsedData.longestStreak)
                    ? Math.max(0, parsedData.longestStreak)
                    : 0,

            lastActivityDate:
                typeof parsedData.lastActivityDate === "string"
                    ? parsedData.lastActivityDate
                    : null
        };

        // Перевіряємо актуальність серії.
        synchronizeStreak();

    } catch (error) {
        console.error("Помилка завантаження даних:", error);

        state = createDefaultData();

        try {
            localStorage.removeItem(CONFIG.storageKey);
        } catch (storageError) {
            console.error("Не вдалося очистити сховище:", storageError);
        }

        showToast("Дані пошкоджені. Створено новий профіль.");
    }
}


function resetData() {
    state = createDefaultData();

    saveData();

    renderApplication();

    showToast("Прогрес успішно скинуто.");
}


/* =====================================================
   6. XP & LEVEL SYSTEM
===================================================== */

/*
    Кожен наступний рівень потребує більше XP.

    Рівень 1: 100 XP.
    Рівень 2: 150 XP.
    Рівень 3: 200 XP.
    Рівень 4: 250 XP.

    Формула:
    XP = 100 + (level - 1) * 50
*/


function getXPForLevel(level) {
    return 100 + (level - 1) * 50;
}


// Отримання загального накопиченого XP.
function getTotalXP() {
    return state.totalXP;
}


// Розрахунок рівня та залишку XP.
function calculateLevel(totalXP = getTotalXP()) {
    let level = 1;

    let remainingXP = totalXP;

    while (remainingXP >= getXPForLevel(level)) {
        remainingXP -= getXPForLevel(level);

        level++;
    }

    const requiredXP = getXPForLevel(level);

    const progress = Math.floor(
        (remainingXP / requiredXP) * 100
    );

    return {
        level,
        currentXP: remainingXP,
        requiredXP,
        progress
    };
}


// Отримання кількості виконаних завдань.
function getCompletedTasksCount() {
    return state.tasks.filter(task => task.completed).length;
}


// Оновлення відображення XP та рівня.
function updateXPDisplay() {
    const totalXP = getTotalXP();

    const levelData = calculateLevel(totalXP);

    const elements = {
        homeXP: totalXP,
        totalXP: totalXP,
        homeLevel: levelData.level,
        profileLevel: levelData.level,
        profileXP: totalXP
    };

    Object.entries(elements).forEach(([id, value]) => {
        const element = getElement(id);

        if (element) {
            element.textContent = value;
        }
    });

    const progressBar = getElement("levelProgress");

    if (progressBar) {
        progressBar.style.width = `${levelData.progress}%`;
    }

    const progressText = getElement("levelProgressText");

    if (progressText) {
        progressText.textContent =
            `${levelData.currentXP} / ${levelData.requiredXP} XP`;
    }

    const progressPercent = getElement("levelProgressPercent");

    if (progressPercent) {
        progressPercent.textContent = `${levelData.progress}%`;
    }

    return levelData;
}


/* =====================================================
   7. DAILY STREAK SYSTEM
===================================================== */

/*
    Серія збільшується тільки один раз на день.

    Наступний календарний день:
    +1 до серії.

    Пропуск дня:
    серія скидається.

    Повторна активність сьогодні:
    серія не змінюється.
*/


function registerActivity() {
    const today = getDateKey();

    // Перша активність.
    if (!state.lastActivityDate) {
        state.currentStreak = 1;
    }

    // Якщо активність була в інший день.
    else if (state.lastActivityDate !== today) {
        const difference = getDaysDifference(
            state.lastActivityDate,
            today
        );

        if (difference === 1) {
            state.currentStreak++;
        } else {
            state.currentStreak = 1;
        }
    }

    // Запам'ятовуємо день активності.
    state.lastActivityDate = today;

    // Оновлюємо найдовшу серію.
    state.longestStreak = Math.max(
        state.longestStreak,
        state.currentStreak
    );

    // Зберігаємо історію активності.
    state.activityHistory[today] =
        (state.activityHistory[today] || 0) + 1;
}


// Перевірка серії при відкритті застосунку.
function synchronizeStreak() {
    if (!state.lastActivityDate) {
        state.currentStreak = 0;

        return;
    }

    const today = getDateKey();

    const difference = getDaysDifference(
        state.lastActivityDate,
        today
    );

    if (difference > 1 || difference < 0) {
        state.currentStreak = 0;
    }
}


// Відображення серії.
function updateStreakDisplay() {
    const elements = [
        "headerStreak",
        "currentStreak"
    ];

    elements.forEach(id => {
        const element = getElement(id);

        if (element) {
            element.textContent = state.currentStreak;
        }
    });

    const longest = getElement("longestStreak");

    if (longest) {
        longest.textContent = state.longestStreak;
    }
}


/* =====================================================
   8. TASK MANAGEMENT
===================================================== */

let currentTaskFilter = "all";

let currentCategoryFilter = "all";


// Відкриття модального вікна.
function openTaskModal(task = null) {
    const modal = getElement("taskModal");

    const form = getElement("taskForm");

    form.reset();

    getElement("taskId").value = "";

    getElement("taskReward").value = 20;

    getElement("taskModalTitle").textContent = task
        ? "Редагувати завдання"
        : "Нове завдання";

    if (task) {
        getElement("taskId").value = task.id;

        getElement("taskTitle").value = task.title;

        getElement("taskDescription").value =
            task.description || "";

        getElement("taskCategory").value = task.category;

        getElement("taskReward").value = task.reward;
    }

    openModal(modal);
}


// Відкриття модального вікна.
function openModal(modal) {
    if (!modal) {
        return;
    }

    modal.classList.add("open");

    modal.setAttribute("aria-hidden", "false");
}


// Закриття модального вікна.
function closeModal(modal) {
    if (!modal) {
        return;
    }

    modal.classList.remove("open");

    modal.setAttribute("aria-hidden", "true");
}


// Створення або редагування завдання.
function handleTaskSubmit(event) {
    event.preventDefault();

    const id = getElement("taskId").value;

    const title = getElement("taskTitle").value.trim();

    const description =
        getElement("taskDescription").value.trim();

    const category = getElement("taskCategory").value;

    const reward = Number(
        getElement("taskReward").value
    );

    // Перевірка назви.
    if (!title) {
        showToast("Введи назву завдання.");

        return;
    }

    // Перевірка категорії.
    if (!CONFIG.categories.includes(category)) {
        showToast("Обери правильну категорію.");

        return;
    }

    // Перевірка нагороди.
    if (
        !Number.isInteger(reward) ||
        reward < CONFIG.minTaskXP ||
        reward > CONFIG.maxTaskXP
    ) {
        showToast("XP має бути від 1 до 500.");

        return;
    }

    // Редагування завдання.
    if (id) {
        const task = state.tasks.find(item => item.id === id);

        if (!task) {
            showToast("Завдання не знайдено.");

            return;
        }

        task.title = title;

        task.description = description;

        task.category = category;

        // Нагороду виконаного завдання не змінюємо.
        if (!task.completed) {
            task.reward = reward;
        }

        showToast("Завдання оновлено.");
    }

    // Створення нового завдання.
    else {
        const newTask = {
            id: generateId(),

            title,

            description,

            category,

            reward,

            completed: false,

            createdAt: new Date().toISOString(),

            completedAt: null
        };

        state.tasks.push(newTask);

        showToast("Нове завдання створено.");
    }

    saveData();

    closeModal(getElement("taskModal"));

    renderApplication();
}


// Виконання завдання.
function completeTask(taskId) {
    const task = state.tasks.find(item => item.id === taskId);

    if (!task || task.completed) {
        return;
    }

    const previousLevel = calculateLevel().level;

    // Позначаємо завдання виконаним.
    task.completed = true;

    task.completedAt = new Date().toISOString();

    // Нараховуємо XP тільки один раз.
    state.totalXP += task.reward;

    // Реєструємо активність.
    registerActivity();

    const newLevel = calculateLevel().level;

    saveData();

    renderApplication();

    showToast(`+${task.reward} XP отримано! ✦`);

    // Перевіряємо підвищення рівня.
    if (newLevel > previousLevel) {
        showToast(
            `🎉 Новий рівень! Тепер ти Level ${newLevel}.`
        );
    }

    // Перевіряємо досягнення.
    checkAchievements();
}


// Видалення завдання.
function deleteTask(taskId) {
    const task = state.tasks.find(item => item.id === taskId);

    if (!task) {
        return;
    }

    const confirmed = window.confirm(
        `Видалити завдання "${task.title}"?`
    );

    if (!confirmed) {
        return;
    }

    // Видаляємо завдання зі списку.
    // Накопичений XP при цьому не змінюється.
    state.tasks = state.tasks.filter(item => {
        return item.id !== taskId;
    });

    saveData();

    renderApplication();

    showToast("Завдання видалено.");
}


// Редагування завдання.
function editTask(taskId) {
    const task = state.tasks.find(item => item.id === taskId);

    if (!task) {
        return;
    }

    openTaskModal(task);
}


// Отримання відфільтрованих завдань.
function getFilteredTasks() {
    return state.tasks.filter(task => {
        const matchesStatus =
            currentTaskFilter === "all" ||
            (currentTaskFilter === "active" && !task.completed) ||
            (currentTaskFilter === "completed" && task.completed);

        const matchesCategory =
            currentCategoryFilter === "all" ||
            task.category === currentCategoryFilter;

        return matchesStatus && matchesCategory;
    });
}


// Створення картки завдання.
function createTaskCard(task) {
    const card = document.createElement("article");

    card.className = task.completed
        ? "task-card completed"
        : "task-card";

    // Заголовок.
    const header = document.createElement("div");

    header.className = "task-card-header";

    const title = createTextElement(
        "h3",
        "",
        task.title
    );

    header.appendChild(title);

    card.appendChild(header);

    // Опис.
    if (task.description) {
        card.appendChild(
            createTextElement(
                "p",
                "task-description",
                task.description
            )
        );
    }

    // Інформація про завдання.
    const meta = document.createElement("div");

    meta.className = "task-meta";

    meta.appendChild(
        createTextElement(
            "span",
            "task-category",
            task.category
        )
    );

    meta.appendChild(
        createTextElement(
            "span",
            "task-xp",
            `+${task.reward} XP`
        )
    );

    meta.appendChild(
        createTextElement(
            "span",
            "task-date",
            formatDate(task.createdAt)
        )
    );

    card.appendChild(meta);

    // Кнопки керування.
    const actions = document.createElement("div");

    actions.className = "task-actions";

    if (!task.completed) {
        const completeButton = createTextElement(
            "button",
            "task-action-button complete-action",
            "✓ Виконати"
        );

        completeButton.type = "button";

        completeButton.addEventListener("click", () => {
            completeTask(task.id);
        });

        actions.appendChild(completeButton);

    } else {
        actions.appendChild(
            createTextElement(
                "span",
                "task-date",
                "✓ Виконано"
            )
        );
    }

    // Кнопка редагування.
    const editButton = createTextElement(
        "button",
        "task-action-button",
        "Редагувати"
    );

    editButton.type = "button";

    editButton.disabled = task.completed;

    editButton.addEventListener("click", () => {
        editTask(task.id);
    });

    actions.appendChild(editButton);

    // Кнопка видалення.
    const deleteButton = createTextElement(
        "button",
        "task-action-button delete-action",
        "Видалити"
    );

    deleteButton.type = "button";

    deleteButton.addEventListener("click", () => {
        deleteTask(task.id);
    });

    actions.appendChild(deleteButton);

    card.appendChild(actions);

    return card;
}


// Відображення завдань.
function renderTasks() {
    const container = getElement("taskList");

    const homeContainer = getElement("homeTaskList");

    if (!container || !homeContainer) {
        return;
    }

    container.replaceChildren();

    homeContainer.replaceChildren();

    const filteredTasks = getFilteredTasks();

    // Якщо немає завдань.
    if (filteredTasks.length === 0) {
        container.appendChild(
            createTextElement(
                "div",
                "empty-state",
                "Завдань не знайдено. Спробуй змінити фільтр."
            )
        );

    } else {
        filteredTasks.forEach(task => {
            container.appendChild(createTaskCard(task));
        });
    }

    // На головній показуємо максимум три активні завдання.
    const previewTasks = state.tasks
        .filter(task => !task.completed)
        .slice(0, 3);

    if (previewTasks.length === 0) {
        homeContainer.appendChild(
            createTextElement(
                "div",
                "empty-state",
                "Поки немає активних завдань. Час створити перше!"
            )
        );

        return;
    }

    previewTasks.forEach(task => {
        homeContainer.appendChild(createTaskCard(task));
    });
}


/* =====================================================
   9. ACHIEVEMENTS SYSTEM
===================================================== */

function checkAchievements() {
    const completedTasks = getCompletedTasksCount();

    const level = calculateLevel().level;

    const streak = state.currentStreak;

    ACHIEVEMENTS.forEach(achievement => {
        const alreadyUnlocked =
            Boolean(state.unlockedAchievements[achievement.id]);

        if (alreadyUnlocked) {
            return;
        }

        let unlocked = false;

        switch (achievement.type) {
            case "tasks":
                unlocked =
                    completedTasks >= achievement.requirement;
                break;

            case "level":
                unlocked =
                    level >= achievement.requirement;
                break;

            case "streak":
                unlocked =
                    streak >= achievement.requirement;
                break;
        }

        if (unlocked) {
            state.unlockedAchievements[achievement.id] =
                new Date().toISOString();

            showToast(
                `🏆 Досягнення відкрито: ${achievement.title}!`
            );
        }
    });

    saveData();

    renderAchievements();
}


// Відображення досягнень.
function renderAchievements() {
    const container = getElement("achievementList");

    if (!container) {
        return;
    }

    container.replaceChildren();

    let unlockedCount = 0;

    ACHIEVEMENTS.forEach(achievement => {
        const unlockedDate =
            state.unlockedAchievements[achievement.id];

        const isUnlocked = Boolean(unlockedDate);

        if (isUnlocked) {
            unlockedCount++;
        }

        const card = document.createElement("article");

        card.className = isUnlocked
            ? "achievement-card unlocked"
            : "achievement-card";

        // Іконка.
        const icon = createTextElement(
            "div",
            "achievement-icon",
            isUnlocked ? achievement.icon : "🔒"
        );

        // Інформація.
        const info = document.createElement("div");

        info.className = "achievement-info";

        info.appendChild(
            createTextElement(
                "h3",
                "",
                achievement.title
            )
        );

        info.appendChild(
            createTextElement(
                "p",
                "",
                achievement.description
            )
        );

        if (isUnlocked) {
            info.appendChild(
                createTextElement(
                    "p",
                    "",
                    `Відкрито: ${formatDate(unlockedDate)}`
                )
            );
        }

        // Статус.
        const status = createTextElement(
            "span",
            "achievement-status",
            isUnlocked ? "ВІДКРИТО" : "ЗАБЛОКОВАНО"
        );

        card.append(icon, info, status);

        container.appendChild(card);
    });

    const countElement = getElement("unlockedAchievements");

    if (countElement) {
        countElement.textContent =
            `${unlockedCount} / ${ACHIEVEMENTS.length}`;
    }

    const progress = getElement("achievementProgress");

    if (progress) {
        progress.style.width =
            `${(unlockedCount / ACHIEVEMENTS.length) * 100}%`;
    }
}


/* =====================================================
   10. DAILY PROGRESS
===================================================== */

function updateDailyProgress() {
    const today = getDateKey();

    // Кількість завдань, виконаних сьогодні.
    const completedToday = state.tasks.filter(task => {
        return (
            task.completed &&
            task.completedAt &&
            getDateKey(new Date(task.completedAt)) === today
        );
    }).length;

    const totalTasks = state.tasks.length;

    const percent = totalTasks > 0
        ? Math.round((completedToday / totalTasks) * 100)
        : 0;

    const completedElement = getElement("todayCompleted");

    const totalElement = getElement("todayTotal");

    const percentElement = getElement("dailyProgressPercent");

    if (completedElement) {
        completedElement.textContent = completedToday;
    }

    if (totalElement) {
        totalElement.textContent = totalTasks;
    }

    if (percentElement) {
        percentElement.textContent = `${percent}%`;
    }

    const circle = getElement("dailyProgressCircle");

    if (circle) {
        circle.style.setProperty("--progress", `${percent}%`);
    }

    const message = getElement("dailyMessage");

    if (message) {
        if (totalTasks === 0) {
            message.textContent = "Створи перше завдання.";
        } else if (completedToday === 0) {
            message.textContent = "Час зробити перший крок.";
        } else if (percent === 100) {
            message.textContent =
                "Чудова робота! Усі завдання виконано.";
        } else {
            message.textContent = "Продовжуй рухатися вперед!";
        }
    }
}


/* =====================================================
   11. STATISTICS
===================================================== */

function updateStatistics() {
    const totalXP = getTotalXP();

    const completedTasks = getCompletedTasksCount();

    const level = calculateLevel().level;

    const unlockedCount = Object.keys(
        state.unlockedAchievements
    ).filter(id => {
        return ACHIEVEMENTS.some(item => item.id === id);
    }).length;

    // Основні показники.
    const elements = {
        statisticsXP: totalXP,
        statisticsTasks: completedTasks,
        statisticsLevel: level,
        statisticsAchievements: unlockedCount,
        totalXP: totalXP,
        completedTasks: completedTasks,
        longestStreak: state.longestStreak
    };

    // Додаткові показники, якщо такі елементи є в HTML.
    const optionalElements = {
        allXP: totalXP,
        allTasks: completedTasks,
        allLevel: level,
        unlockedCount: unlockedCount
    };

    const allElements = {
        ...elements,
        ...optionalElements
    };

    Object.entries(allElements).forEach(([id, value]) => {
        const element = getElement(id);

        if (element) {
            element.textContent = value;
        }
    });

    renderActivityChart();
}


// Графік активності за останні сім днів.
function renderActivityChart() {
    const chart = getElement("activityChart");

    if (!chart) {
        return;
    }

    chart.replaceChildren();

    const days = [];

    // Отримуємо останні сім днів.
    for (let i = 6; i >= 0; i--) {
        const date = new Date();

        date.setDate(date.getDate() - i);

        const key = getDateKey(date);

        days.push({
            key,

            label: date.toLocaleDateString("uk-UA", {
                weekday: "short"
            }),

            count: state.activityHistory[key] || 0
        });
    }

    const maxCount = Math.max(
        1,
        ...days.map(day => day.count)
    );

    // Створюємо стовпчики графіка.
    days.forEach(day => {
        const dayElement = document.createElement("div");

        dayElement.className = "chart-day";

        const wrapper = document.createElement("div");

        wrapper.className = "chart-bar-wrapper";

        const bar = document.createElement("div");

        bar.className = "chart-bar";

        const height = day.count > 0
            ? Math.max(5, (day.count / maxCount) * 100)
            : 3;

        bar.style.height = `${height}%`;

        bar.title = `${day.count} завдань`;

        wrapper.appendChild(bar);

        dayElement.appendChild(wrapper);

        dayElement.appendChild(
            createTextElement(
                "span",
                "",
                day.label
            )
        );

        chart.appendChild(dayElement);
    });
}


/* =====================================================
   12. PROFILE MANAGEMENT
===================================================== */

function updateProfile() {
    const name = state.name || CONFIG.defaultName;

    const nameElements = [
        "welcomeName",
        "homePlayerName",
        "profileName"
    ];

    nameElements.forEach(id => {
        const element = getElement(id);

        if (element) {
            element.textContent = name;
        }
    });

    // Оновлюємо аватари.
    const avatarElements = [
        getElement("homeAvatar"),
        getElement("profileAvatar")
    ];

    avatarElements.forEach(element => {
        if (!element) {
            return;
        }

        element.onerror = () => {
            element.onerror = null;

            element.src = CONFIG.defaultAvatar;
        };

        element.src = state.avatar || CONFIG.defaultAvatar;
    });

    const joinDate = getElement("joinDate");

    if (joinDate) {
        joinDate.textContent = formatDate(state.createdAt);
    }

    const todayDate = getElement("todayDate");

    if (todayDate) {
        todayDate.textContent =
            new Date().toLocaleDateString("uk-UA", {
                day: "numeric",
                month: "long"
            });
    }
}


// Зміна імені.
function changeProfileName() {
    const newName = window.prompt(
        "Введи нове ім'я:",
        state.name
    );

    if (newName === null) {
        return;
    }

    const cleanedName = newName.trim();

    if (!cleanedName) {
        showToast("Ім'я не може бути порожнім.");

        return;
    }

    if (cleanedName.length > 30) {
        showToast("Максимальна довжина імені — 30 символів.");

        return;
    }

    state.name = cleanedName;

    saveData();

    updateProfile();

    showToast("Ім'я успішно змінено.");
}


// Завантаження аватара.
function handleAvatarUpload(event) {
    const file = event.target.files[0];

    if (!file) {
        return;
    }

    if (!file.type.startsWith("image/")) {
        showToast("Обери файл зображення.");

        event.target.value = "";

        return;
    }

    if (file.size > CONFIG.avatarMaxSize) {
        showToast("Максимальний розмір аватара — 1 МБ.");

        event.target.value = "";

        return;
    }

    const reader = new FileReader();

    reader.onload = () => {
        const image = new Image();

        image.onload = () => {
            // Зменшуємо зображення, щоб економити місце.
            const canvas = document.createElement("canvas");

            const maxDimension = 256;

            const scale = Math.min(
                1,
                maxDimension / Math.max(image.width, image.height)
            );

            canvas.width = Math.round(image.width * scale);

            canvas.height = Math.round(image.height * scale);

            const context = canvas.getContext("2d");

            if (!context) {
                showToast("Не вдалося обробити аватар.");

                return;
            }

            context.drawImage(
                image,
                0,
                0,
                canvas.width,
                canvas.height
            );

            // Зберігаємо зменшений аватар у JPEG.
            const compressedAvatar = canvas.toDataURL(
                "image/jpeg",
                0.8
            );

            state.avatar = compressedAvatar;

            const saved = saveData();

            if (saved) {
                updateProfile();

                showToast("Аватар успішно змінено.");
            }
        };

        image.onerror = () => {
            showToast("Не вдалося відкрити зображення.");
        };

        image.src = reader.result;
    };

    reader.onerror = () => {
        showToast("Не вдалося завантажити зображення.");
    };

    reader.readAsDataURL(file);

    event.target.value = "";
}


/* =====================================================
   13. NAVIGATION
===================================================== */

function navigateTo(pageName) {
    const validPages = [
        "home",
        "tasks",
        "achievements",
        "profile",
        "statistics"
    ];

    if (!validPages.includes(pageName)) {
        return;
    }

    // Приховуємо всі сторінки.
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    // Відкриваємо потрібну сторінку.
    const targetPage = getElement(`page-${pageName}`);

    if (!targetPage) {
        return;
    }

    targetPage.classList.add("active");

    // Оновлюємо активну кнопку навігації.
    document.querySelectorAll("[data-page]").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === pageName
        );
    });

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


// Ініціалізація навігації.
function initializeNavigation() {
    document.querySelectorAll("[data-page]").forEach(button => {
        button.addEventListener("click", event => {
            event.preventDefault();

            navigateTo(button.dataset.page);
        });
    });
}


/* =====================================================
   14. MODAL EVENTS
===================================================== */

function initializeModals() {
    // Кнопки закриття модальних вікон.
    document.querySelectorAll("[data-close-modal]").forEach(button => {
        button.addEventListener("click", () => {
            const modal = getElement(button.dataset.closeModal);

            closeModal(modal);
        });
    });

    // Закриття при натисканні поза вікном.
    document.querySelectorAll(".modal-overlay").forEach(modal => {
        modal.addEventListener("click", event => {
            if (event.target === modal) {
                closeModal(modal);
            }
        });
    });

    // Закриття клавішею Escape.
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            document.querySelectorAll(".modal-overlay.open").forEach(modal => {
                closeModal(modal);
            });
        }
    });
}


/* =====================================================
   15. FILTER EVENTS
===================================================== */

function initializeFilters() {
    // Фільтр за статусом.
    document.querySelectorAll("[data-status]").forEach(button => {
        button.addEventListener("click", () => {
            currentTaskFilter = button.dataset.status;

            document.querySelectorAll("[data-status]").forEach(item => {
                item.classList.toggle(
                    "active",
                    item.dataset.status === currentTaskFilter
                );
            });

            renderTasks();
        });
    });

    // Фільтр за категорією.
    const categoryFilter = getElement("categoryFilter");

    if (categoryFilter) {
        categoryFilter.addEventListener("change", event => {
            currentCategoryFilter = event.target.value;

            renderTasks();
        });
    }
}


/* =====================================================
   16. NOTIFICATIONS
===================================================== */

function showToast(message) {
    const container = getElement("toastContainer");

    if (!container) {
        console.info(message);

        return;
    }

    const toast = createTextElement(
        "div",
        "toast",
        message
    );

    container.appendChild(toast);

    window.setTimeout(() => {
        toast.remove();
    }, 3500);
}


// Інформаційне модальне вікно.
function showMessage(title, message) {
    const titleElement = getElement("messageModalTitle");

    const textElement = getElement("messageModalText");

    if (titleElement) {
        titleElement.textContent = title;
    }

    if (textElement) {
        textElement.textContent = message;
    }

    openModal(getElement("messageModal"));
}


/* =====================================================
   17. PROFILE & SETTINGS EVENTS
===================================================== */

function initializeSettings() {
    const changeNameButton = getElement("changeNameButton");

    if (changeNameButton) {
        changeNameButton.addEventListener(
            "click",
            changeProfileName
        );
    }

    const avatarInput = getElement("avatarInput");

    if (avatarInput) {
        avatarInput.addEventListener(
            "change",
            handleAvatarUpload
        );
    }

    const statisticsButton = getElement("openStatisticsButton");

    if (statisticsButton) {
        statisticsButton.addEventListener(
            "click",
            () => navigateTo("statistics")
        );
    }

    const settingsButton = getElement("settingsButton");

    if (settingsButton) {
        settingsButton.addEventListener(
            "click",
            () => navigateTo("profile")
        );
    }

    const resetButton = getElement("resetProgressButton");

    if (resetButton) {
        resetButton.addEventListener("click", () => {
            const confirmed = window.confirm(
                "Ти впевнений? Усі завдання, XP, рівні та досягнення буде видалено."
            );

            if (confirmed) {
                resetData();
            }
        });
    }

    const aboutButton = getElement("aboutButton");

    if (aboutButton) {
        aboutButton.addEventListener("click", () => {
            showMessage(
                "Про LEVEL UP",
                "LEVEL UP — персональна система саморозвитку у форматі гри. Виконуй завдання, отримуй XP, відкривай досягнення та відстежуй свій прогрес. Дані зберігаються локально у браузері на цьому пристрої."
            );
        });
    }
}


/* =====================================================
   18. TASK EVENTS
===================================================== */

function initializeTaskEvents() {
    const addTaskButton = getElement("addTaskButton");

    if (addTaskButton) {
        addTaskButton.addEventListener(
            "click",
            () => openTaskModal()
        );
    }

    const taskForm = getElement("taskForm");

    if (taskForm) {
        taskForm.addEventListener(
            "submit",
            handleTaskSubmit
        );
    }
}


/* =====================================================
   19. TELEGRAM WEB APP INTEGRATION
===================================================== */

// Читає кольори з tg.themeParams і встановлює змінні CSS.
// Акцентний червоний LEVEL UP залишається незмінним в обох темах.
function applyTelegramTheme(tg) {
    if (!tg?.themeParams) {
        return;
    }

    const theme = tg.themeParams;
    const root = document.documentElement;
    const isLight = tg.colorScheme === "light";

    // Фірмові кольори сайту — запасний варіант, якщо Telegram їх не передав.
    const bgColor = theme.bg_color || (isLight ? "#FFFFFF" : "#080808");
    const textColor = theme.text_color || (isLight ? "#111111" : "#FFFFFF");

    root.style.setProperty("--bg-color", bgColor);
    root.style.setProperty("--text-color", textColor);

    if (theme.hint_color) {
        root.style.setProperty("--text-secondary", theme.hint_color);
    } else {
        root.style.removeProperty("--text-secondary");
    }

    if (theme.secondary_bg_color) {
        root.style.setProperty("--bg-secondary", theme.secondary_bg_color);
    } else {
        root.style.removeProperty("--bg-secondary");
    }

    // Світлі поверхні, рамки й тіні вмикаються класом (див. style.css).
    root.classList.toggle("theme-light", isLight);

    // Шапка й фон самого вікна Telegram у тон сторінки.
    tg.setHeaderColor(bgColor);
    tg.setBackgroundColor(bgColor);

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
        themeMeta.setAttribute("content", bgColor);
    }
}

function initializeTelegram() {
    if (!window.Telegram || !window.Telegram.WebApp) {
        console.info(
            "LEVEL UP запущено у звичайному браузері."
        );

        return;
    }

    const telegram = window.Telegram.WebApp;

    try {
        // Повідомляємо Telegram, що застосунок готовий.
        telegram.ready();

        // Розгортаємо Mini App.
        telegram.expand();

        // Отримуємо інформацію користувача.
        const telegramUser = telegram.initDataUnsafe?.user;

        // Використовуємо ім'я Telegram лише для нового профілю.
        if (
            telegramUser &&
            telegramUser.first_name &&
            state.name === CONFIG.defaultName
        ) {
            state.name = telegramUser.first_name;

            saveData();

            updateProfile();
        }

        // Підлаштовуємо кольори під тему Telegram і стежимо за її зміною.
        applyTelegramTheme(telegram);

        telegram.onEvent("themeChanged", function () {
            applyTelegramTheme(telegram);
        });

        console.info("Telegram WebApp ініціалізовано.");

    } catch (error) {
        console.error(
            "Помилка Telegram SDK:",
            error
        );
    }
}


/* =====================================================
   20. APPLICATION RENDERING
===================================================== */

function renderApplication() {
    updateXPDisplay();

    updateStreakDisplay();

    updateProfile();

    updateDailyProgress();

    updateStatistics();

    renderTasks();

    renderAchievements();
}


/* =====================================================
   21. DAILY MOTIVATION
===================================================== */

// Фрази для картки мотивації у стилі LEVEL UP.
const MOTIVATION_PHRASES = [
    "Кожен виконаний крок наближає тебе до великої мети!",
    "Дисципліна важливіша за мотивацію. Продовжуй!",
    "Твій сьогоднішній прогрес — фундамент завтрашнього успіху.",
    "Не порівнюй себе з іншими. Змагайся із собою вчорашнім.",
    "Навіть маленький крок — це краще, ніж стояти на місці.",
    "Твій наступний рівень починається з дії просто зараз.",
    "Помилки — це досвід. Використовуй його, щоб стати сильнішим.",
    "Послідовність перемагає ідеальний план, який так і не почали."
];

// Лічильник натискань діє лише протягом поточного сеансу сторінки.
let clickCount = 0;

function initializeMotivationCard() {
    const button = getElement("motivationButton");
    const message = getElement("motivationText");
    const timestamp = getElement("motivationTimestamp");
    const counter = getElement("motivationClickCount");

    if (!button || !message || !timestamp || !counter) {
        return;
    }

    button.addEventListener("click", function () {
        const randomIndex = Math.floor(Math.random() * MOTIVATION_PHRASES.length);

        message.textContent = MOTIVATION_PHRASES[randomIndex];
        timestamp.textContent = "Оновлено о " + new Date().toLocaleTimeString();

        clickCount += 1;
        counter.textContent = clickCount;
    });
}


/* =====================================================
   21.1. DAILY QUEST + TELEGRAM MAINBUTTON
===================================================== */

// Квести у стилі LEVEL UP — короткі виклики на саморозвиток.
const QUEST_TASKS = [
    "Прочитай 10 сторінок корисної книги без телефону поруч.",
    "Зроби 30 хвилин глибокої роботи без жодних сповіщень.",
    "Запиши 3 цілі на завтра та одну головну на тиждень.",
    "Сьогодні жодних солодощів і фастфуду. Тримай дисципліну!",
    "Відклади 10% від сьогоднішніх витрат на свою мету.",
    "Пройди 7000 кроків і провітри голову.",
    "Вивчи 10 нових слів іноземною мовою.",
    "Ляж спати до 23:00 — відновлення теж частина прогресу."
];

// Спорядження для наплічника у стилі LEVEL UP.
const INVENTORY_POOL = [
    "📓 Блокнот цілей",
    "💧 Пляшка води",
    "🎧 Навушники фокусу",
    "⏱️ Таймер Pomodoro",
    "📚 Книга дня",
    "👟 Кросівки для пробіжки",
    "🧘 Килимок для медитації",
    "💰 Скарбничка мрії"
];

// Поточний обраний квест.
let currentTask = null;

// Поточний вміст наплічника.
let currentInventory = [];

// Що саме надіслати, коли користувач натисне MainButton.
let mainButtonPayload = null;

// Фірмові кольори кнопки Telegram під дизайн LEVEL UP.
const MAIN_BUTTON_STYLE = {
    color: "#E32636",
    text_color: "#FFFFFF"
};

function getTelegramApp() {
    return window.Telegram && window.Telegram.WebApp
        ? window.Telegram.WebApp
        : null;
}

function pickRandomQuest() {
    // Не даємо випасти тому самому квесту двічі поспіль.
    const options = QUEST_TASKS.filter(function (task) {
        return task !== currentTask;
    });

    return options[Math.floor(Math.random() * options.length)];
}

function pickRandomItems(count) {
    const pool = INVENTORY_POOL.slice();

    // Перемішування Фішера–Єйтса.
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = pool[i];
        pool[i] = pool[j];
        pool[j] = temp;
    }

    return pool.slice(0, count);
}

// Перезапускає анімацію та підсвічує активну картку.
function activateCard(card) {
    card.classList.remove("is-active");
    void card.offsetWidth;
    card.classList.add("is-active");
}

// Показує підказку лише під карткою, чию дію зараз виконає MainButton.
function showSendHint(hintId) {
    ["questSendHint", "inventorySendHint"].forEach(function (id) {
        const hint = getElement(id);

        if (hint) {
            hint.hidden = id !== hintId;
        }
    });
}

// Налаштовує системну кнопку Telegram під конкретну дію.
function showMainButton(text, payload, hintId) {
    const tg = getTelegramApp();

    mainButtonPayload = payload;

    if (!tg) {
        return;
    }

    showSendHint(hintId);

    tg.MainButton.setParams(MAIN_BUTTON_STYLE);
    tg.MainButton.setText(text);
    tg.MainButton.show();

    if (tg.HapticFeedback) {
        tg.HapticFeedback.impactOccurred("light");
    }
}

// tg.sendData працює лише тоді, коли Mini App відкрито кнопкою під полем
// вводу (reply-клавіатура). Якщо його відкрито інлайн-кнопкою або кнопкою
// «Меню», Telegram передає query_id, а sendData мовчки ігнорується.
function canSendDataToChat(tg) {
    return !(tg.initDataUnsafe && tg.initDataUnsafe.query_id);
}

function handleMainButtonClick() {
    const tg = getTelegramApp();

    if (!tg || !mainButtonPayload) {
        return;
    }

    if (!canSendDataToChat(tg)) {
        const hint =
            "Щоб надіслати це в чат, закрий застосунок і відкрий його " +
            "кнопкою «🚀 Відкрити LEVEL UP» під полем вводу.\n\n" +
            "Немає кнопки? Надішли боту /app.";

        if (tg.showAlert) {
            tg.showAlert(hint);
        } else {
            alert(hint);
        }

        return;
    }

    tg.sendData(JSON.stringify(mainButtonPayload));
}

function initializeMainButton() {
    const tg = getTelegramApp();

    if (tg) {
        // Обробник кліку системної кнопки реєструємо один раз.
        tg.MainButton.onClick(handleMainButtonClick);
    }
}

function initializeQuestCard() {
    const button = getElement("quest-button");
    const card = getElement("questCard");
    const label = getElement("questLabel");
    const text = getElement("questText");

    if (!button || !card || !label || !text) {
        return;
    }

    button.addEventListener("click", function () {
        currentTask = pickRandomQuest();

        text.textContent = currentTask;
        label.textContent = "ACTIVE QUEST";
        button.textContent = "🔄 Інший квест";

        activateCard(card);

        showMainButton(
            "Надіслати завдання в чат 🚀",
            { type: "quest", task: currentTask },
            "questSendHint"
        );
    });
}

function initializeInventoryCard() {
    const button = getElement("inventory-button");
    const card = getElement("inventoryCard");
    const label = getElement("inventoryLabel");
    const text = getElement("inventoryText");
    const list = getElement("inventoryList");

    if (!button || !card || !label || !text || !list) {
        return;
    }

    button.addEventListener("click", function () {
        currentInventory = pickRandomItems(3);

        label.textContent = "BACKPACK READY";
        text.textContent = "Сьогодні з тобою:";
        button.textContent = "🔄 Перепакувати";

        list.innerHTML = "";
        currentInventory.forEach(function (item) {
            const li = document.createElement("li");
            li.textContent = item;
            list.appendChild(li);
        });
        list.hidden = false;

        activateCard(card);

        showMainButton(
            "Надіслати спорядження в чат 🎒",
            { type: "inventory", items: currentInventory },
            "inventorySendHint"
        );
    });
}


/* =====================================================
   22. INITIALIZATION
===================================================== */

function initializeApplication() {
    try {
        // 1. Завантажуємо збережені дані.
        loadData();

        // 2. Ініціалізуємо Telegram після завантаження даних.
        initializeTelegram();

        // 3. Налаштовуємо навігацію.
        initializeNavigation();

        // 3.1. Підключаємо інтерактивну картку мотивації.
        initializeMotivationCard();

        // 3.2. Підключаємо MainButton Telegram, «Квест дня» та «Наплічник».
        initializeMainButton();
        initializeQuestCard();
        initializeInventoryCard();

        // 4. Налаштовуємо модальні вікна.
        initializeModals();

        // 5. Підключаємо фільтри.
        initializeFilters();

        // 6. Підключаємо роботу із завданнями.
        initializeTaskEvents();

        // 7. Підключаємо налаштування профілю.
        initializeSettings();

        // 8. Оновлюємо інтерфейс.
        renderApplication();

        // 9. Перевіряємо доступні досягнення.
        checkAchievements();

        // 10. Зберігаємо актуальні дані.
        saveData();

        console.info(
            "LEVEL UP успішно запущено!"
        );

    } catch (error) {
        console.error(
            "Помилка ініціалізації LEVEL UP:",
            error
        );

        showToast("Помилка запуску застосунку.");
    }
}


/* =====================================================
   22. APPLICATION START
===================================================== */

// Запускаємо застосунок після завантаження HTML.
document.addEventListener(
    "DOMContentLoaded",
    initializeApplication
);
