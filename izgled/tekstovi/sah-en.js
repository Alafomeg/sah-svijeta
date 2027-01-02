// Pravila za Classic Chess na engleskom. Hrvatska su u sah-hr.js.
export default `
  <p>The usual rules of chess apply, with castling, en passant and promotion.</p>
  <h3>How to play</h3>
  <ul>
    <li>Tap your piece, then a marked square. The move is played at once.</li>
    <li>To castle, move the king two squares toward the rook.</li>
  </ul>
  <h3>Premove</h3>
  <p>While the computer is thinking, tap your piece and a square. The move is played as soon as it is your turn. If it is not legal then, it is cancelled. A pawn reaching the end becomes a queen. Tapping the board cancels the premove.</p>
  <h3>Time</h3>
  <p>Each player has their own clock. With 5 + 3 you have 5 minutes for the whole game and gain 3 seconds after every move. If your time runs out, you lose. If the opponent has only a king, it is a draw.</p>
  <h3>Draw</h3>
  <ul>
    <li>Stalemate: a player is not in check but has no legal move.</li>
    <li>The same position for the third time.</li>
    <li>50 moves by each player without a capture or a pawn move.</li>
    <li>Too few pieces to checkmate.</li>
  </ul>`;
