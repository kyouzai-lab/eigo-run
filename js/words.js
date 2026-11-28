// 小学校で習う英単語（絵文字で表せるもの）
// [英単語, 絵文字, ジャンル]。まちがいの選択肢は同じジャンルから出す（各ジャンル5語以上）
export const GENRES = [
  { id: 'all', name: 'ぜんぶ', icon: '🌈' },
  { id: 'food', name: '食べ物', icon: '🍎' },
  { id: 'animal', name: '動物', icon: '🐶' },
  { id: 'sport', name: 'スポーツ', icon: '⚽' },
  { id: 'nature', name: '天気・自然', icon: '☀️' },
  { id: 'color', name: '色', icon: '🎨' },
  { id: 'job', name: '仕事', icon: '🧑‍🏫' },
  { id: 'thing', name: '身の回り', icon: '✏️' },
  { id: 'place', name: '町・乗り物', icon: '🚃' },
  { id: 'body', name: '体・気持ち', icon: '😄' },
];

export const WORDS = [
  // 食べ物
  ['apple', '🍎', 'food'], ['banana', '🍌', 'food'], ['grapes', '🍇', 'food'], ['peach', '🍑', 'food'], ['lemon', '🍋', 'food'],
  ['melon', '🍈', 'food'], ['strawberry', '🍓', 'food'], ['cherry', '🍒', 'food'], ['orange', '🍊', 'food'], ['tomato', '🍅', 'food'],
  ['pineapple', '🍍', 'food'], ['watermelon', '🍉', 'food'], ['kiwi fruit', '🥝', 'food'], ['carrot', '🥕', 'food'], ['onion', '🧅', 'food'],
  ['potato', '🥔', 'food'], ['corn', '🌽', 'food'], ['mushroom', '🍄', 'food'], ['green pepper', '🫑', 'food'], ['bread', '🍞', 'food'],
  ['rice', '🍚', 'food'], ['egg', '🥚', 'food'], ['milk', '🥛', 'food'], ['cake', '🍰', 'food'], ['ice cream', '🍨', 'food'],
  ['pizza', '🍕', 'food'], ['hamburger', '🍔', 'food'], ['sandwich', '🥪', 'food'], ['spaghetti', '🍝', 'food'], ['curry and rice', '🍛', 'food'],
  ['sushi', '🍣', 'food'], ['noodles', '🍜', 'food'], ['salad', '🥗', 'food'], ['steak', '🥩', 'food'], ['French fries', '🍟', 'food'],
  ['hot dog', '🌭', 'food'], ['popcorn', '🍿', 'food'], ['pudding', '🍮', 'food'], ['doughnut', '🍩', 'food'], ['cookie', '🍪', 'food'],
  ['chocolate', '🍫', 'food'], ['juice', '🧃', 'food'], ['tea', '🍵', 'food'], ['rice ball', '🍙', 'food'], ['fried chicken', '🍗', 'food'],
  // 動物
  ['dog', '🐶', 'animal'], ['cat', '🐱', 'animal'], ['rabbit', '🐰', 'animal'], ['panda', '🐼', 'animal'], ['lion', '🦁', 'animal'],
  ['bear', '🐻', 'animal'], ['monkey', '🐵', 'animal'], ['pig', '🐷', 'animal'], ['koala', '🐨', 'animal'], ['tiger', '🐯', 'animal'],
  ['elephant', '🐘', 'animal'], ['giraffe', '🦒', 'animal'], ['horse', '🐴', 'animal'], ['cow', '🐮', 'animal'], ['sheep', '🐑', 'animal'],
  ['mouse', '🐭', 'animal'], ['frog', '🐸', 'animal'], ['snake', '🐍', 'animal'], ['bird', '🐦', 'animal'], ['penguin', '🐧', 'animal'],
  ['fish', '🐟', 'animal'], ['whale', '🐳', 'animal'], ['dolphin', '🐬', 'animal'], ['owl', '🦉', 'animal'], ['chicken', '🐔', 'animal'],
  ['zebra', '🦓', 'animal'], ['gorilla', '🦍', 'animal'], ['turtle', '🐢', 'animal'], ['duck', '🦆', 'animal'], ['fox', '🦊', 'animal'],
  ['squirrel', '🐿️', 'animal'], ['hamster', '🐹', 'animal'], ['butterfly', '🦋', 'animal'], ['bee', '🐝', 'animal'], ['ant', '🐜', 'animal'],
  ['spider', '🕷️', 'animal'], ['shark', '🦈', 'animal'], ['octopus', '🐙', 'animal'], ['crab', '🦀', 'animal'], ['dinosaur', '🦖', 'animal'],
  // スポーツ・音楽
  ['soccer', '⚽', 'sport'], ['baseball', '⚾', 'sport'], ['basketball', '🏀', 'sport'], ['tennis', '🎾', 'sport'], ['volleyball', '🏐', 'sport'],
  ['table tennis', '🏓', 'sport'], ['badminton', '🏸', 'sport'], ['swimming', '🏊', 'sport'], ['skiing', '⛷️', 'sport'], ['skating', '⛸️', 'sport'],
  ['rugby', '🏉', 'sport'], ['golf', '⛳', 'sport'], ['boxing', '🥊', 'sport'], ['cycling', '🚴', 'sport'], ['surfing', '🏄', 'sport'],
  ['piano', '🎹', 'sport'], ['guitar', '🎸', 'sport'], ['violin', '🎻', 'sport'], ['drum', '🥁', 'sport'], ['trumpet', '🎺', 'sport'],
  // 天気・自然
  ['sunny', '☀️', 'nature'], ['cloudy', '☁️', 'nature'], ['rainy', '🌧️', 'nature'], ['snowy', '❄️', 'nature'], ['windy', '🌬️', 'nature'],
  ['rainbow', '🌈', 'nature'], ['moon', '🌙', 'nature'], ['star', '⭐', 'nature'], ['mountain', '⛰️', 'nature'], ['sea', '🌊', 'nature'],
  ['flower', '🌸', 'nature'], ['tree', '🌳', 'nature'], ['snowman', '⛄', 'nature'], ['volcano', '🌋', 'nature'], ['beach', '🏖️', 'nature'],
  ['fire', '🔥', 'nature'], ['earth', '🌏', 'nature'], ['leaf', '🍁', 'nature'],
  // 色
  ['red', '🟥', 'color'], ['blue', '🟦', 'color'], ['yellow', '🟨', 'color'], ['green', '🟩', 'color'], ['purple', '🟪', 'color'],
  ['orange', '🟧', 'color'], ['black', '⬛', 'color'], ['white', '⬜', 'color'], ['brown', '🟫', 'color'],
  // 仕事
  ['doctor', '🧑‍⚕️', 'job'], ['teacher', '🧑‍🏫', 'job'], ['police officer', '👮', 'job'], ['firefighter', '🧑‍🚒', 'job'], ['cook', '🧑‍🍳', 'job'],
  ['farmer', '🧑‍🌾', 'job'], ['singer', '🧑‍🎤', 'job'], ['pilot', '🧑‍✈️', 'job'], ['astronaut', '🧑‍🚀', 'job'], ['artist', '🧑‍🎨', 'job'],
  ['scientist', '🧑‍🔬', 'job'], ['soccer player', '⛹️', 'job'],
  // 身の回り
  ['pencil', '✏️', 'thing'], ['book', '📕', 'thing'], ['notebook', '📓', 'thing'], ['ruler', '📏', 'thing'], ['scissors', '✂️', 'thing'],
  ['bag', '🎒', 'thing'], ['clock', '🕒', 'thing'], ['computer', '💻', 'thing'], ['cap', '🧢', 'thing'], ['T-shirt', '👕', 'thing'],
  ['shoes', '👟', 'thing'], ['glasses', '👓', 'thing'], ['umbrella', '☂️', 'thing'], ['key', '🔑', 'thing'], ['camera', '📷', 'thing'],
  ['TV', '📺', 'thing'], ['bed', '🛏️', 'thing'], ['cup', '☕', 'thing'], ['ball', '🏐', 'thing'], ['gift', '🎁', 'thing'],
  // 町・乗り物
  ['school', '🏫', 'place'], ['hospital', '🏥', 'place'], ['station', '🚉', 'place'], ['house', '🏠', 'place'], ['castle', '🏯', 'place'],
  ['convenience store', '🏪', 'place'], ['bank', '🏦', 'place'], ['hotel', '🏨', 'place'], ['shrine', '⛩️', 'place'], ['park', '🏞️', 'place'],
  ['car', '🚗', 'place'], ['bus', '🚌', 'place'], ['bike', '🚲', 'place'], ['train', '🚃', 'place'], ['airplane', '✈️', 'place'],
  ['ship', '🚢', 'place'], ['taxi', '🚕', 'place'], ['truck', '🚚', 'place'], ['rocket', '🚀', 'place'], ['helicopter', '🚁', 'place'],
  // 体・気持ち
  ['eye', '👁️', 'body'], ['ear', '👂', 'body'], ['nose', '👃', 'body'], ['mouth', '👄', 'body'], ['hand', '✋', 'body'],
  ['foot', '🦶', 'body'], ['leg', '🦵', 'body'], ['tooth', '🦷', 'body'], ['happy', '😄', 'body'], ['sad', '😢', 'body'],
  ['angry', '😠', 'body'], ['sleepy', '😪', 'body'], ['tired', '😫', 'body'], ['surprised', '😲', 'body'], ['hot', '🥵', 'body'],
  ['cold', '🥶', 'body'], ['hungry', '🤤', 'body'],
];
