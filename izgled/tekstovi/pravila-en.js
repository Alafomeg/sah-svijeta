// Pravila igre na engleskom, za prozor s uputama. Hrvatska su u pravila-hr.js.
export default ({ sekundi, najmanje, najvise, remi }) => `  <h3>Goal</h3>
  <p>The player whose king is the last one left on the board wins.</p>
  <h3>Round</h3>
  <ul>
    <li>Everyone chooses a move secretly and at the same time. Each player has only one move per round.</li>
    <li>You have ${sekundi} seconds to choose, unless a different time was entered before the game (${najmanje} to ${najvise}). In an online game it is entered by the player who created the room.</li>
    <li>The moves are then played one by one, in order of priority.</li>
    <li>If you do not choose in time, you skip the round.</li>
    <li>You may not move the same piece twice in a row, except the king.</li>
  </ul>
  <h3>Order of priority</h3>
  <p>The player who has captured more pieces moves first. If that is equal, compare in this order:</p>
  <ol><li>whose king is closer to the sun</li><li>whose king is further east</li><li>whose king is further south</li></ol>
  <h3>If the board changes before your move</h3>
  <ul>
    <li>If your piece was captured or its path is blocked, the move fails.</li>
    <li>If your target got away, your piece still moves to that square.</li>
    <li>If an enemy piece has arrived on that square, you capture it. Only a pawn moving straight fails in that case.</li>
  </ul>
  <h3>Map</h3>
  <p>The more players, the bigger the map. For 2-7 players there is also a map without the Americas. On the largest map all 12 nations can be chosen.</p>
  <h3>Land and sea</h3>
  <p>Blue squares are sea, all others are land. In one move a piece may cross only once from land to sea or from sea to land.</p>
  <p>When a ship reaches land, it stops on the first land square and becomes a guard. When a guard enters the sea, it becomes a ship.</p>
  <h3>Sun</h3>
  <ul>
    <li>Every round it moves one square west and jumps over any pieces in its way. When it reaches the edge, it returns to the east.</li>
    <li>Pieces cannot stop on the sun or pass through it.</li>
  </ul>
  <h3>Pawn promotion</h3>
  <p>When the sun jumps over exactly one piece and it is a pawn, that pawn is promoted. On land the player chooses the piece, except a king or a ship. At sea the pawn becomes a ship.</p>
  <h3>Capturing a king</h3>
  <ul>
    <li>There is no check or checkmate: a king must be captured like any other piece.</li>
    <li>If you capture a king, you take over that player's whole remaining army, but you still have only one move per round.</li>
  </ul>
  <h3>Draw</h3>
  <p>After ${remi} rounds in a row without a capture the game is a draw.</p>
  <p class="tiho">There is no castling and no en passant.</p>`;
