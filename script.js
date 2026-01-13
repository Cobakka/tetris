//Determine the size of each grid cell (определлиния размер каждой ячейки сетки)
const gridSpace = 30; //ячейка сетки

//Declare variables (объявить переменные)
let fallingPiece; //фигура
let gridPieces = []; //сетка для фигуры
let lineFades = []; //нижняя линия
let gridWorkers = []; //рабочая сетка

let currentScore = 0; //текущий счет
let currentLevel = 0; //текущий уровень
let linesCleared = 0; //линия очистки

let ticks = 0; //галочки, пометки
let updateEvery = 15; //каждое обновление
let updateEveryCurrent = 15; //текущее обновлени
let fallSpeed = gridSpace * 0.5; //скорость падения
let pauseGame = false; //остановка игры
let gameOver = false; //пройгрыш

//Define the edges of game area (определить границы игровой зоны)
const gameEdgeLeft = 150; //левый край
const gameEdgeRight = 450; //правый край

//Define the colors for the pieces (определить цвета деталей)
const colors = [
  "#dca3ff",
  "#ff90a0",
  "#80ffb4",
  "#ff7666",
  "#70d3f5",
  "#b2e77d",
  "#ffd700",
];

//Class for each square in a piece (класс для каждого квадрата в произведении)
class Square {
  constructor(x, y, type) {
    this.pos = createVector(x, y);
    this.type = type;
  }

  //Show the square
  show() {
    strokeWeight(2);
    const colorDark = "#092e1d";
    const colorMid = colors[this.type];

    fill(colorMid);
    stroke(25);
    rect(this.pos.x, this.pos.y, gridSpace - 1, gridSpace - 1);

    noStroke();
    fill(255);
    rect(this.pos.x + 6, this.pos.y + 6, 18, 2);
    rect(this.pos.x + 6, this.pos.y + 6, 2, 16);
    fill(25);
    rect(this.pos.x + 6, this.pos.y + 20, 18, 2);
    rect(this.pos.x + 22, this.pos.y + 6, 2, 16);
  }
}

class PlayPiece {
  //чертеж объекта По нему создают экземпляр фигуры в игре
  constructor() {
    //Это функция, которая запускается когда создаётся новая фигура
    this.pos = createVector(0, 0); //создать вектор
    this.rotation = 0;
    this.nextPieceType = Math.floor(Math.random() * 7); //следующий тип детали / Math.floor() функция которая возвращает число, округлённое вниз до ближайшего целого (в сторону −∞)
    this.nextPieces = []; //Массив “клеточек/блоков” для следующей фигуры (превью)
    this.pieceType = 0; //Тип текущей фигуры (какая сейчас падает).
    this.pieces = []; //Массив “клеточек/блоков” текущей фигуры
    this.orientation = []; //Текущее положение/ориентация фигуры (обычно набор точек, где находятся блоки относительно центра).
    this.fallen = false; //Флаг “упала ли фигура окончательно”.
  }

  //Generate the next piece (генерация следующего куска)
  nextPiece() {
    this.nextPieceType = pseudoRandom(this.pieceType);
    this.nextPieces = [];
    //Это метод, который вызывают, когда нужно сгенерировать следующую фигуру (например, когда текущая уже упала и надо подготовить новую + превью)
    const points = orientPoints(this.nextPieceType, 0);

    // Внутреннее окно превью
    const previewX = 465;
    const previewY = 410;
    const previewW = 120;
    const previewH = 120;

    // Найдём границы фигуры в координатах points (минимумы и максимумы)
    let minX = points[0][0],
      maxX = points[0][0];
    let minY = points[0][1],
      maxY = points[0][1];

    for (let i = 1; i < points.length; i++) {
      minX = Math.min(minX, points[i][0]);
      maxX = Math.max(maxX, points[i][0]);
      minY = Math.min(minY, points[i][1]);
      maxY = Math.max(maxY, points[i][1]);
    }

    // Реальные размеры фигуры в пикселях
    const shapeW = (maxX - minX + 1) * gridSpace;
    const shapeH = (maxY - minY + 1) * gridSpace;

    // Стартовая позиция, чтобы фигура оказалась по центру окна превью
    const startX = previewX + (previewW - shapeW) / 2 - minX * gridSpace;
    const startY = previewY + (previewH - shapeH) / 2 - minY * gridSpace;

    this.nextPieces = [];
    for (let i = 0; i < 4; i++) {
      this.nextPieces.push(
        new Square(
          startX + points[i][0] * gridSpace,
          startY + points[i][1] * gridSpace,
          this.nextPieceType
        )
      );
    }
  }

  //Make the piece fall (заставьте кусок упасть)
  fall(amount) {
    if (!this.futureCollision(0, amount, this.rotation)) {
      this.addPos(0, amount);
      this.fallen = true;
    } else {
      if (!this.fallen) {
        pauseGame = true;
        gameOver = true;
      } else {
        this.commitShape();
      }
    }
  }

  //Reset the current piece (сбросить текущий фрагмент)
  resetPiece() {
    this.rotation = 0;
    this.fallen = false;
    this.pos.x = 330;
    this.pos.y = -60;

    this.pieceType = this.nextPieceType;

    this.nextPiece();
    this.newPoints();
  }

  //Generate the points for the current piece (сгенирируйте очки текущего фрагмента)
  newPoints() {
    const points = orientPoints(this.pieceType, this.rotation);
    this.orientation = points;
    this.pieces = [];

    for (let i = 0; i < points.length; i++) {
      this.pieces.push(
        new Square(
          this.pos.x + points[i][0] * gridSpace,
          this.pos.y + points[i][1] * gridSpace,
          this.pieceType
        )
      );
    }
  }

  //Update the position of the current piece (Обновление позиции текущего фрагмента)
  updatePoints() {
    if (this.pieces) {
      const points = orientPoints(this.pieceType, this.rotation);
      this.orientation = points;

      for (let i = 0; i < 4; i++) {
        this.pieces[i].pos.x = this.pos.x + points[i][0] * gridSpace;
        this.pieces[i].pos.y = this.pos.y + points[i][1] * gridSpace;
      }
    }
  }

  //Add an offset to the position of current piece (добавить смещение текущего фрагмента)
  addPos(x, y) {
    this.pos.x += x;
    this.pos.y += y;

    if (this.pieces) {
      for (let i = 0; i < 4; i++) {
        this.pieces[i].pos.x += x;
        this.pieces[i].pos.y += y;
      }
    }
  }

  //Check if there will be a collision in the future (проверьте не произойдут ли столкновения в будущем)
  futureCollision(x, y, rotation) {
    let xx, yy;
    let points = null;

    if (rotation !== this.rotation) {
      points = orientPoints(this.pieceType, rotation);
    }

    for (let i = 0; i < this.pieces.length; i++) {
      if (points) {
        xx = this.pos.x + points[i][0] * gridSpace;
        yy = this.pos.y + points[i][1] * gridSpace;
      } else {
        xx = this.pieces[i].pos.x + x;
        yy = this.pieces[i].pos.y + y;
      }

      // Стены и пол
      if (
        xx < gameEdgeLeft ||
        xx + gridSpace > gameEdgeRight ||
        yy + gridSpace > height
      ) {
        return true;
      }

      // Столкновение с уже зафиксированными квадратами
      for (let j = 0; j < gridPieces.length; j++) {
        if (xx === gridPieces[j].pos.x) {
          if (
            yy >= gridPieces[j].pos.y &&
            yy < gridPieces[j].pos.y + gridSpace
          ) {
            return true;
          }
          if (
            yy + gridSpace > gridPieces[j].pos.y &&
            yy + gridSpace <= gridPieces[j].pos.y + gridSpace
          ) {
            return true;
          }
        }
      }
    }

    return false;
  }

  //Handle user input (оработка ввода пользователя)
  input(key) {
    switch (key) {
      case LEFT_ARROW:
        if (!this.futureCollision(-gridSpace, 0, this.rotation)) {
          this.addPos(-gridSpace, 0);
        }
        break;

      case RIGHT_ARROW:
        if (!this.futureCollision(gridSpace, 0, this.rotation)) {
          this.addPos(gridSpace, 0);
        }
        break;

      case UP_ARROW:
        let newRotation = this.rotation + 1;
        if (newRotation > 3) {
          newRotation = 0;
        }
        if (!this.futureCollision(0, 0, newRotation)) {
          this.rotation = newRotation;
          this.updatePoints();
        }
        break;
    }
  }

  //Rotate the current piece (поворот текущего фрагмента)
  rotate() {
    this.rotation += 1;
    if (this.rotation > 3) {
      this.rotation = 0;
    }
    this.updatePoints();
  }

  //Show the current piece ( покажи текущий фрагмент)
  show() {
    for (let i = 0; i < this.pieces.length; i++) {
      this.pieces[i].show();
    }
    for (let i = 0; i < this.nextPieces.length; i++) {
      this.nextPieces[i].show();
    }
  }

  //Commit the current shape to the grid (Подтвердите текущую фигуру на сетке)
  commitShape() {
    for (let i = 0; i < this.pieces.length; i++) {
      gridPieces.push(this.pieces[i]);
    }
    this.resetPiece();
    analyzeGrid();
  }
}

//Setup function called once at beginning (функция настройки вызывается один раз в начале)
function setup() {
  createCanvas(600, 540);

  //Create a new falling piece (создать новый падающий элемент)
  fallingPiece = new PlayPiece(); //падающий элемент = новый игровой элемент
  fallingPiece.resetPiece(); //падающий элемент, сброс элемента

  //Set the font for the text (задайть шрифт для текста)
  textFont("Ubuntu");
}

//Draw function cslled repeatedly (функция отрисовки вызывается многократно)
function draw() {
  //Signsture declaration can only be used (деклорация о подписании может быть использована только)

  //Define colors used in the game (определить цвета используемые в игре)
  const colorDark = "#0d0d0d"; //'const' declaration must be initium (объявление конст должно быть инициализировано)
  const colorLight = "#304550";
  const colorBackground = "#e1eeb0";

  //Set the background color (задайть цвет фону)
  background(colorBackground);

  //Draw the right side info panel (нарисуй информационную панель справа)
  fill(25);
  noStroke();
  rect(gameEdgeRight, 0, 150, height); //прямой, правый край, высота

  //Draw the left side info panel (нарисуй информационную панель слева)
  rect(0, 0, gameEdgeLeft, height);

  //Draw the score rectangle (нарисуй прямоугольник счета)
  fill(colorBackground);
  rect(450, 80, 150, 70);

  //Draw the next piece rectangle (нарисуй следующий фрагмент прямоугольникк)
  rect(460, 405, 130, 130, 5, 5);

  //Draw the level rectangle (нарисуй прямоугольник уровня)
  rect(460, 210, 130, 60, 5, 5);

  //Draw the lines rectangle (нарисуй прямоугольник линий)
  rect(460, 280, 130, 60, 5, 5);

  //Draw the score lines (нарисуй счетные линии)
  fill(colorLight);
  rect(450, 85, 150, 20);
  rect(450, 110, 150, 4);
  rect(450, 140, 150, 4);

  //Draw the score banner (нарисуй счетный баннер)
  fill(colorBackground);
  rect(460, 60, 130, 35, 5, 5);

  //Draw the score banner inner rectangle (нарисуй внутренний прямоугольник с номером счета)
  strokeWeight(3); //толщина обводки
  noFill(); //без заливки
  stroke(colorLight); //цвет обводки
  rect(465, 65, 120, 25, 5, 5);

  //Draw the next piece inner rectangle (нарисуй следующий внутренний фрагмент прямоугольника с номером счета)
  stroke(colorLight);
  rect(465, 410, 120, 120, 5, 5);

  //Draw the level inner rectangle (нарисуй внутренний прямоугольник уровня)
  rect(465, 215, 120, 50, 5, 5);

  //Draw the lines inner rectangle (нарисуй внутркнние линии образующие прямоугольник)
  rect(465, 285, 120, 50, 5, 5);

  //Draw the info labels (нарисуй информационные этикетки)
  fill(25); //заливка
  noStroke(); //без обводки
  textSize(24); //размкр текста
  textAlign(CENTER); //выравнивание текста
  text("Score", 525, 85); //текст счета размер
  text("Level", 525, 238); //текст уровня размер
  text("Lines", 525, 308); //текст линий размер

  //Draw the actual info (нарисуй актуальную информацию)
  textSize(24); //размер текста
  textAlign(RIGHT); //выравнивание текста по правой стороне
  text(currentScore, 560, 135); //размер текста для текущего счета
  text(currentLevel, 560, 260); //размер текста для текущего уровня
  text(linesCleared, 560, 330); //размер текста для линии очистки

  //Draw the game border (нарисуйте игровые границы)
  stroke(colorDark);
  line(gameEdgeRight, 0, gameEdgeRight, height);

  //Show the falling piece (покажи падающий кусок)
  fallingPiece.show(); // падающий кусок покажи

  //Speed up the falling piece if the down arrow (ускорьте падение фигуры, если будет нажата стрелка в низ)
  if (keyIsDown(DOWN_ARROW)) {
    //если клавиши вниз не работает
    updateEvery = 2; //обнавление каждые 2
  } else {
    updateEvery = updateEveryCurrent; //каждые обновления = текущие обновления
  }

  //Update the game starte (обновлять начало игры)
  if (!pauseGame) {
    //пауза игры
    ticks++; //отметка
    if (ticks >= updateEvery) {
      //отметка больше или равна кадлому обновлению
      ticks = 0;
      fallingPiece.fall(fallSpeed); //падающий кусок падает со скоростью падения
    }
  }

  //Show the grid pieces (покажи фрагмент сетки)
  for (let i = 0; i < gridPieces.length; i++) {
    //фрагмент сетки.длина
    gridPieces[i].show();
  }

  //Show the fading lines (покажи исчезающие линии)
  for (let i = 0; i < lineFades.length; i++) {
    lineFades[i].show();
  }
  lineFades = lineFades.filter((f) => !f.isDead());

  //Process the grid workers (обработка сетевых работников)
  if (gridWorkers.length > 0) {
    //проверкка работников, из примера сначала проверить деньги перед тем как что то купить
    gridWorkers[0].work(); //сетевой раюотник работать!
  }

  //Explain the controls (объясните элементы управления)
  textAlign(CENTER);
  fill(255);
  noStroke();
  textSize(14);
  text("Controls:\n↑\n← ↓ →\n", 75, 155);
  text("Left and Right:\nmove side to side", 75, 230);
  text("Up:\nrotate", 75, 280);
  text("Down:\nfall faster", 75, 330);
  text("R:\nreset game", 75, 380);

  //Show the game over text (покажи текст конец игры)
  if (gameOver) {
    fill(colorDark);
    textSize(54);
    textAlign(CENTER);
    text("Game Over!", 300, 270);
  }

  //Draw the game border (нарисуй границы игры)
  strokeWeight(3); //толщина обводки
  stroke("#304550");
  noFill();
  rect(0, 0, width, height);
}

//Function called when a key is pessed (функция вызываемая при нажатии клавиши)
function keyPressed() {
  if (keyCode === 82) {
    //'r' key
    resetGame();
  }
  if (!pauseGame) {
    if (keyCode === LEFT_ARROW) {
      fallingPiece.input(LEFT_ARROW);
    } else if (keyCode === RIGHT_ARROW) {
      fallingPiece.input(RIGHT_ARROW);
    }
    if (keyCode === UP_ARROW) {
      fallingPiece.input(UP_ARROW);
    }
  }
}

//Generate a pseudo-rundom number for the next piece (генирация псевдо случайного номера фрагмента)
function pseudoRandom(previous) {
  let roll = Math.floor(Math.random() * 8);
  if (roll === previous || roll === 7) {
    roll = Math.floor(Math.random() * 7);
  }
  return roll;
}

function orientPoints(type, rotation) {
  const pieces = [
    // 0: I
    [
      [
        [-2, 0],
        [-1, 0],
        [0, 0],
        [1, 0],
      ],
      [
        [0, -1],
        [0, 0],
        [0, 1],
        [0, 2],
      ],
      [
        [-2, 1],
        [-1, 1],
        [0, 1],
        [1, 1],
      ],
      [
        [1, -1],
        [1, 0],
        [1, 1],
        [1, 2],
      ],
    ],
    // 1: J
    [
      [
        [-1, 0],
        [0, 0],
        [1, 0],
        [1, 1],
      ],
      [
        [0, -1],
        [0, 0],
        [0, 1],
        [1, -1],
      ],
      [
        [-1, -1],
        [-1, 0],
        [0, 0],
        [1, 0],
      ],
      [
        [-1, 1],
        [0, -1],
        [0, 0],
        [0, 1],
      ],
    ],
    // 2: L
    [
      [
        [-1, 0],
        [0, 0],
        [1, 0],
        [-1, 1],
      ],
      [
        [0, -1],
        [0, 0],
        [0, 1],
        [1, 1],
      ],
      [
        [1, -1],
        [-1, 0],
        [0, 0],
        [1, 0],
      ],
      [
        [-1, -1],
        [0, -1],
        [0, 0],
        [0, 1],
      ],
    ],
    // 3: O
    [
      [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ],
      [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ],
      [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ],
      [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ],
    ],
    // 4: S
    [
      [
        [0, 0],
        [1, 0],
        [-1, 1],
        [0, 1],
      ],
      [
        [0, -1],
        [0, 0],
        [1, 0],
        [1, 1],
      ],
      [
        [0, 0],
        [1, 0],
        [-1, 1],
        [0, 1],
      ],
      [
        [0, -1],
        [0, 0],
        [1, 0],
        [1, 1],
      ],
    ],
    // 5: T
    [
      [
        [-1, 0],
        [0, 0],
        [1, 0],
        [0, 1],
      ],
      [
        [0, -1],
        [0, 0],
        [0, 1],
        [1, 0],
      ],
      [
        [0, -1],
        [-1, 0],
        [0, 0],
        [1, 0],
      ],
      [
        [-1, 0],
        [0, -1],
        [0, 0],
        [0, 1],
      ],
    ],
    // 6: Z
    [
      [
        [-1, 0],
        [0, 0],
        [0, 1],
        [1, 1],
      ],
      [
        [1, -1],
        [0, 0],
        [1, 0],
        [0, 1],
      ],
      [
        [-1, 0],
        [0, 0],
        [0, 1],
        [1, 1],
      ],
      [
        [1, -1],
        [0, 0],
        [1, 0],
        [0, 1],
      ],
    ],
  ];

  const r = ((rotation % 4) + 4) % 4;
  return pieces[type][r];
}

//Analyze the grid and clear lines if necessary (анализ сетки и очищение линий, если необходимо)
function analyzeGrid() {
  let score = 0;
  while (checkLines()) {
    score += 100;
    linesCleared += 1;
    if (linesCleared % 10 === 0) {
      currentLevel += 1;
      if (updateEveryCurrent > 2) {
        updateEveryCurrent -= 1;
      }
    }
  }
  if (score > 100) {
    score *= 2;
  }
  currentScore += score;
}

//Check if there are any complete lines in the grid (проверь, если там где то полные строки в сетке)
function checkLines() {
  for (let y = 0; y < height; y += gridSpace) {
    let count = 0;
    for (let i = 0; i < gridPieces.length; i++) {
      if (gridPieces[i].pos.y === y) {
        count++;
      }
    }
    if (count === 10) {
      lineFades.push(new FadeLine(y));
      //Remove the pieces at this y-coordinate (удалите кординаты по это точке y кординаты)
      gridPieces = gridPieces.filter((piece) => piece.pos.y !== y);

      //Move down the pieces above this y-coordinate (переместите фигуры вниз выше кординаты y)
      for (let i = 0; i < gridPieces.length; i++) {
        if (gridPieces[i].pos.y < y) {
          gridPieces[i].pos.y += gridSpace;
        }
      }
      return true;
    }
  }
  return false;
}

//Class for the grid worker (класс для работника сетки)
class Worker {
  constructor(y, amount) {
    this.amountActual = 0; //актуальное количество
    this.amountTotal = amount; //общее количество
    this.yVal = y;
  }

  //Perform work on the grid (выполнить работы на сетке)
  work() {
    if (this.amountActual < this.amountTotal) {
      for (let j = 0; j < gridPieces.length; j++) {
        if (gridPieces[j].pos.y < this.yVal) {
          gridPieces[j].pos.y += 5;
        }
      }
      this.amountActual += 5;
    } else {
      gridWorkers.shift();
    }
  }
}

class FadeLine {
  constructor(y) {
    this.y = y;
    this.life = 30; // сколько кадров будет жить эффект
  }

  show() {
    // рисуем полупрозрачную полосу поверх линии
    noStroke();
    fill(255, 255, 255, this.life * 8); // чем меньше life, тем прозрачнее
    rect(gameEdgeLeft, this.y, gameEdgeRight - gameEdgeLeft, gridSpace);
    this.life--;
  }

  isDead() {
    return this.life <= 0;
  }
}

//Reset the game state (сброс игры)
function resetGame() {
  fallingPiece = new PlayPiece();
  fallingPiece.resetPiece();
  gridPieces = [];
  lineFades = [];
  gridWorkers = [];
  currentScore = 0;
  currentLevel = 1;
  linesCleared = 0;
  ticks = 0;
  updateEvery = 15;
  updateEveryCurrent = 15;
  fallSpeed = gridSpace * 0.5;
  pauseGame = false;
  gameOver = false;
}
