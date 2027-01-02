// Pravila Nation Wara na engleskom, za prozor s uputama. Hrvatska su u nation-hr.js.
export default ({ remi }) => `
  <h3>Goal</h3>
  <p>Two players, two countries. Whoever captures the enemy king wins. There is no check or checkmate.</p>
  <h3>Moves</h3>
  <ul>
    <li>You take turns, one move each. Who starts is decided by a draw.</li>
    <li>Tap your piece, then a marked square. The move is played at once.</li>
    <li>You may move the same piece several times in a row.</li>
    <li>There is no sun and no order of priority.</li>
  </ul>
  <h3>Map</h3>
  <ul>
    <li>The two countries are joined at the middle of their sides, the way they lie on the world map: side by side or one above the other. Each army is worth 40 points.</li>
    <li>Black and grey squares are neutral land, like a third country between you.</li>
    <li>Country land, sea and neutral land are three kinds of squares. The kind may change only once per move.</li>
    <li>So you cannot cross neutral squares straight into the other country: stop on a neutral square in one move and go on in the next.</li>
    <li>A ship that lands on a neutral square becomes a guard.</li>
  </ul>
  <h3>Movement</h3>
  <p>Pieces, land, sea and ships work the same as in World War. Only the pawn is different:</p>
  <ul>
    <li>A pawn may always move forward, towards the enemy country. It may always capture diagonally forward.</li>
    <li>It may move backward or sideways only if that takes it farther from its own king.</li>
  </ul>
  <h3>Pawn promotion</h3>
  <p>A pawn is promoted when it lands on the last land square of its row in the enemy country. When one country is above the other, the column counts instead of the row. You choose the piece, except a king or a ship.</p>
  <h3>Time</h3>
  <p>Each player has their own clock. With 5 + 3 you have 5 minutes for the whole game and gain 3 seconds after every move. If your time runs out, you lose. The clocks stand still while a move is being shown.</p>
  <h3>Premove</h3>
  <p>While the computer is thinking, tap your piece and a square. The move is played as soon as it is your turn. If it is not legal then, it is cancelled. A promoted pawn becomes a queen. Tapping the board cancels the premove.</p>
  <h3>Draw</h3>
  <p>After ${remi} rounds without a capture. A round is one move by each player.</p>`;
