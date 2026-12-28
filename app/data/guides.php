<?php
defined('APNE') || exit;
/* Guides written for Apne Games. {{name}} on its own line puts in a picture from app/lib/figures.php.
   game => [address, title, search title, search description, short line for cards, first published, text] */
return [
'sudoku' => ['how-to-solve-sudoku', 'How to solve Sudoku without guessing', 'How to solve Sudoku: a step-by-step guide', 'Learn to solve Sudoku by logic. Three simple methods with pictures: finding the only place, the only digit, and pairs, plus a routine for hard grids.', 'Three methods that finish most grids', '2026-12-25',
"Many people stop at the same point in a Sudoku: the easy numbers are in, nothing else seems to move, and a guess looks tempting. Please don't. A proper grid has one solution, and each number in it can be reached by a reason you could explain to a friend. This guide shows the three reasons you will use most.

## The rule, and what it really means
Every row, every column and every 3×3 box holds the digits 1 to 9 once each. So each empty cell belongs to three groups at the same time, and a digit in any one of them rules itself out for that cell. Solving is mostly crossing out, not filling in.

## Method 1: the only place for a digit
Pick one digit and one box, and ask where that digit can still go. In the picture we look for the 5 in the top left box. The 5s already on the grid block the first row, the second row, the first column and the second column. One cell is left.

{{sudoku_place}}

This is the fastest method for a human, because you follow a single digit with your eyes and need no notes. Start with the digit that already appears most often. When six or seven of them are placed, the last few usually fall at once.

## Method 2: the only digit for a cell
Now turn the question around: pick one cell and ask which digits it can hold. The marked cell below sees 1, 4 and 9 in its row, 2, 6 and 8 in its column, and 3 and 5 in its box. Only 7 is missing.

{{sudoku_cell}}

Use this on cells where a full-looking row crosses a full-looking box. Counting from 1 to 9 under your breath is a perfectly good technique.

## Method 3: a pair that clears the way
When the first two methods stop working, write small notes: every digit that is still possible in each empty cell of a row. Then look for two cells with the same two digits.

{{sudoku_pair}}

The two marked cells can hold only 2 and 6. We do not know which is which, but together they use up both digits. So 2 and 6 can be removed from the rest of the row. The third cell drops to a single 4, and then the last one must be 8.

The same idea works in columns and boxes, and with three cells sharing three digits.

## A routine for a whole grid
1. Go through the digits 1 to 9 once with method 1. Do not stop to think hard about any of them.
2. Go round again. Each number you placed may have opened another.
3. Look at the fullest rows, columns and boxes with method 2.
4. Only now write notes, and begin with the emptiest-looking problem area rather than the entire grid.
5. Search for pairs, clean the notes, and return to step 1.

After every number you place, look at its row, column and box straight away. Beginners lose more time by missing these follow-ups than by not knowing advanced patterns.

## When a grid goes wrong
If a row ends up with two 8s, the mistake is almost never where you noticed it. It happened several steps earlier. On paper you would start again. Here you can step back with Undo, or keep Check on so that a wrong digit turns red the moment you enter it.

## Which level to choose
On our [Sudoku](/games/sudoku) page, Easy and Medium need only methods 1 and 2. Hard asks for pairs and for digits that are locked into one line of a box. Expert goes further. If you solve Medium comfortably in one sitting, you are ready for Hard, and the Hint button will explain a step in words when you are stuck. For a small daily habit, try the [Daily Sudoku](/daily): it is easier early in the week."],

'ludo' => ['ludo-rules-and-strategy', 'Ludo rules and strategy: how to win more often', 'Ludo rules and strategy: how to win more often', 'Ludo rules explained simply, with real dice odds: when to leave the yard, where to stop, when to capture and how to bring four tokens home first.', 'Real dice odds and better choices', '2026-12-25',
"Ludo looks like pure luck, and one roll certainly is. But every player rolls dozens of times in a full game, and on many of those turns you choose which token to move. Those small choices are where games are won. Here are the rules as we play them on Apne Games, followed by the thinking behind good moves.

## The rules in one minute
- A 6 brings a token out of your yard and onto your start square.
- Tokens travel clockwise, then turn into their own coloured lane. The centre needs the exact number.
- Landing on a single rival token sends it back to its yard.
- Star squares and coloured start squares are safe. Two tokens of one colour on the same square protect each other.
- A 6, a capture or a token reaching home gives you another roll. Three 6s in a row end your turn.
- The first player with all four tokens home wins.

House rules differ. Some families let you come out on a 1, or skip the safe pair. Agree on them before the first roll, not after the first argument.

## What the die is likely to do
You have one chance in six of rolling a 6 on any turn, however long you have been waiting. The die does not remember. Over several turns the chances add up like this:

- within 1 turn: about 17%
- within 3 turns: about 42%
- within 6 turns: about 67%

So a slow start is normal. One player in three is still waiting for the first 6 after six turns.

## How much danger is a token in?
Count the squares between your token and the nearest rival behind it.

{{ludo_danger}}

At a distance of 1 to 6, that rival needs one exact number, which is about a 17% chance on its next roll. Two rival tokens at different distances nearly double it, to a little over 30%. From 7 to 12 squares away, it needs a 6 first and then the right number: roughly 3%. Being seven squares ahead is far safer than being six ahead.

This gives you a simple habit. Before you move, check whether the new square is a star, a shared square, or at least seven squares ahead of the next rival. If it is none of these, see if another token has a better move.

## Five choices that win games
1. **Bring out a second token early.** With only one token on the track you have no choice at all. Two tokens give almost every roll a useful purpose.
2. **Capture the token that has travelled furthest.** Sending home a token that has just come out costs your rival little. One that was about to enter its lane costs them a whole lap.
3. **Take the capture, then look around.** A capture also gives an extra roll, so you can often use it to move the same token out of danger.
4. **Get far tokens into the lane.** Nobody can touch a token in its own coloured lane. Once a token is near the end of the lap, moving it to safety is usually worth more than gaining a few squares elsewhere.
5. **Do not leave everything to one exact number.** Two tokens waiting at different distances from the centre can use two different rolls. Two waiting at the same distance can use only one.

## With three or four players
Everyone goes after the leader. If you are slightly behind with two tokens near home, you may get further than the player who raced ahead. It also pays to notice whose start square you are passing: a rival who rolls a 6 there can place a fresh token right behind you.

## Try it
You can play [Ludo](/games/ludo) against one to three computer players, or choose Friends and pass one phone around the room. Our die gives each number the same chance for everybody, and the computer has no way to see the next roll. No money is involved, only pride."],

'chess' => ['chess-for-beginners', 'Chess for beginners: a plan for your first games', 'Chess for beginners: a plan for first games', 'New to chess? Learn what the pieces are worth, how to open a game, how to spot forks and back-rank mates, and a short check to do before every move.', 'Openings, forks and a check before each move', '2026-12-25',
"You have learned how the pieces move. Then a real game begins, there are thirty possible moves, and nobody has told you which ones are good. This guide gives you a plan for that moment. It will not make you a master, but it will help you avoid most of the ways beginners lose.

## What the pieces are worth
Players use rough values to judge a trade:

- pawn 1
- knight 3 and bishop 3
- rook 5
- queen 9
- the king has no value, because losing it ends the game

If you give a bishop and win a rook, you gained about two pawns. When your opponent offers a trade, do this small sum before you accept.

## The first ten moves
You do not need to memorise openings. Try to do three things, in roughly this order:

1. Put a pawn in the centre, so your pieces have room.
2. Bring out your knights and bishops, one after another, towards the centre.
3. Castle, so your king is behind pawns and your rook joins the game.

{{chess_open}}

Here both sides have followed that plan for three moves. White can castle next. Notice what is missing: nobody has moved the queen, nobody has pushed the edge pawns, and no piece has moved twice. A queen that comes out early gets chased around while the other side develops.

## Look for two targets at once
Many pieces are won with one simple trick, the fork: a single piece attacks two things, and only one can be saved.

{{chess_fork}}

The knight on c7 gives check and attacks the rook in the corner at the same time. Black must deal with the check, and then the rook is lost. Knights are especially good at this because nothing can block their jump. Whenever your knight can reach a square near the enemy king, check what else it would hit.

## Do not get mated on the back rank
A castled king is safe behind its three pawns, but those pawns can also be a cage.

{{chess_mate}}

The white rook has reached the last row. The black king is in check, its own pawns block every way out, and it is mate. To prevent this, move the pawn in front of your king's corner one square when you have a quiet moment. That gives the king a small window.

## The check to do before every move
Most early losses come from leaving a piece where it can simply be taken. Ask these questions every time, even when you are sure:

1. What did my opponent's last move attack?
2. After my move, can any of my pieces be taken for free?
3. Can I give check, capture something, or attack something valuable?

It takes ten seconds. If you do nothing else from this page, do this.

## How to finish a won game
When you are clearly ahead, exchange pieces. With fewer pieces on the board, an extra rook or knight decides more. Then bring your king forward to help a pawn reach the last row and become a queen. One warning: when your opponent has only a king left, make sure it always has a legal move until you give mate. If it has none and is not in check, the game is a draw by stalemate.

## Practise
Start on Easy in our [Chess](/games/chess) game, where the computer leaves you chances. Use Hint to compare your idea with another one, and Undo to try a position twice. When you win on Easy more often than you lose, move up to Medium, which punishes undefended pieces."],

'solitaire' => ['how-to-win-solitaire', 'How to win at Solitaire more often', 'How to win Solitaire: Klondike rules and strategy', 'Win more Klondike Solitaire games: which card to move first, when to empty a column, how to use the stock, and what changes between Draw 1 and Draw 3.', 'Which card to move first, and why', '2026-12-25',
"Klondike Solitaire is easy to play and easy to lose. The usual reason is not bad luck but a move that looked helpful, blocked something, and was forgotten. These habits will save you a surprising number of games.

## A quick reminder of the rules
You build four foundations from ace to king, one for each suit. On the seven columns, cards go down in value and change colour each time: a black 7, then a red 6, then a black 5.

{{sol_run}}

A run like this moves as one piece. Only a king can start an empty column. The stock at the top gives you new cards, one or three at a time.

## The real goal: turn over hidden cards
At the start, 21 cards lie face down. You cannot plan with cards you cannot see, so uncovering them is worth more than points and more than a tidy board.

{{sol_choice}}

Suppose a red 8 is free and either of these black 7s can go on it. Moving the one on the left turns over the first of five hidden cards. The one on the right hides only a single card. Prefer the left: the long columns hold most of the trouble, and you want to open them while you still have room.

## Seven habits
1. **Use what is on the table before drawing.** A new card from the stock can wait. A move on the columns often makes it more useful.
2. **Play aces and twos to the foundation at once.** Nothing you need can be placed on them.
3. **Be slower with threes and above.** A red 5 on the foundation can no longer hold a black 4 on the columns. Try to keep the four suits at similar heights.
4. **Do not empty a column without a king.** An empty space helps only if something can fill it.
5. **Choose your king with care.** If a red king and a black king are both available, look at which queens and jacks you can reach. The wrong colour can lock a column for the rest of the game.
6. **Do not move cards just because you can.** Moving a run from one column to another is useful if it turns over a card, frees a card for the foundation or makes space for a king. Otherwise it only hides your options.
7. **Go through the stock once with your eyes open.** Remember where the cards you need are. In Draw 1 you can reach each of them.

## Draw 1 or Draw 3?
In Draw 1 every stock card becomes available, one at a time. In Draw 3 you see three at once and may play only the top one. Taking one card shifts the order of everything after it, so sometimes the right move is to play a card you do not need, just to reach the one below. Begin with Draw 1. Change to Draw 3 when you win regularly and want to plan further.

## Can every deal be won?
No. Some shuffles are lost before the first move. When we prepared deals for the daily game, a quick computer search with a limited number of steps found a solution for 1,000 out of 1,608 random Draw 1 deals, about 62%. The real share is higher, since a longer search would find more. So if you win fewer than half of your games, there is room to improve, but a loss is not always your fault.

If that bothers you, play the [Daily Solitaire](/daily/solitaire). Each of its deals has been solved in advance, so a way to win always exists.

## Learn from a lost game
Press Restart instead of New. You get the same cards again, and now you know where the aces were hiding. Playing one deal twice teaches more than playing two deals once. You can try that right now on our [Solitaire](/games/solitaire) page, where Undo also lets you look at both sides of a difficult choice."],

'nonogram' => ['how-to-solve-nonograms', 'How to solve Nonograms, step by step', 'How to solve Nonograms: step-by-step with pictures', 'New to Nonograms? Learn how the number clues work, how to use the overlap trick and crosses, and follow a complete 5×5 puzzle from empty grid to picture.', 'The overlap trick and a full example', '2026-12-25',
"A Nonogram begins as an empty grid with numbers along two sides, and ends as a picture. Everything between is logic. If you have ever wondered how people know where to start, this page is for you.

## Reading the clues
Each number is a block of filled squares. The clue 4 3 beside a row means: four filled squares in a row, then at least one empty square, then three more filled squares, in that order. There may be empty squares before, after and between. The clue does not say how many, and that is the puzzle.

## The overlap trick
Take a row of 10 squares with the clue 8. Push the block as far left as it goes, then as far right as it goes.

{{nono_eight}}

Six squares are filled both times. Whatever the answer is, those six must be filled, so you can colour them at once.

It works with several blocks too. For 4 3 the blocks and the gap between them need 4 + 1 + 3 = 8 squares, which leaves 2 squares of play in a row of 10. Any block longer than 2 has an overlap: the 4 gives you two certain squares and the 3 gives you one.

{{nono_two}}

The quick rule: add the numbers and the single gaps, subtract from the width, and compare. A block longer than the play that is left can be started.

## Crosses are half the game
When you know that a square is empty, mark it with a cross. It feels like extra work, but it is what breaks a stuck grid open. A cross next to a finished block shows where the next one can begin. A space of two between crosses can never hold a block of 3.

## A complete example
Here is a small 5×5 puzzle. Follow the steps with your finger.

{{nono_start}}

1. The second and third rows say 5, the full width. Fill both.
2. The first and last columns say 2. They now have two filled squares, so the other squares in them are empty. Cross them out.
3. The fourth row says 3. Its first and last squares are crossed, so the three in the middle are filled.
4. The top row says 1 1. Only three squares are open, and two blocks need a gap, so it must be the second and fourth.
5. The second and fourth columns now have their 4. Cross out their bottom squares. The one square left in the bottom row is filled.

{{nono_end}}

A heart. We never had to try something and hope.

## What to do on bigger grids
- Start with the largest numbers and with rows that are nearly full. Leave rows with only 1s for later.
- Every time a square changes, look at the line that crosses it. Going back and forth between rows and columns is the rhythm of a Nonogram.
- Work inwards from the edges. If the first square of a row is filled, the first block begins there and you know all of it.
- A clue of 0 is a gift: the entire line is crosses.
- When you are stuck, check each line once more for an overlap, now counting only the space between your crosses.

## Common mistakes
The first is forgetting the gap between two blocks. The second is filling a square because the picture seems to want it. The shapes can surprise you, so trust the numbers. The third is losing count in a wide row. On ours, thicker lines mark every five squares to help.

## Where to play
Our [Nonogram](/games/nonogram) page starts at 5×5 and goes up to 30×30. Each puzzle is solved by a program using line logic only before you see it, so a guess is never needed. There is also a new 10×10 picture each day in the [Daily Nonogram](/daily/nonogram).

To practise one step at a time, begin with the [easy puzzles](/games/nonogram/easy) and go on to [medium](/games/nonogram/medium) and [hard](/games/nonogram/hard). The method also works on paper: here are [printable sheets](/games/nonogram/printable) with answers."],

'2048' => ['how-to-win-2048', 'How to reach the 2048 tile', 'How to win 2048: the corner method explained', 'Reach the 2048 tile with one clear plan: keep the largest tile in a corner, build a chain along the edge, and know what to do when the board fills up.', 'The corner method, step by step', '2026-12-25',
"Swiping at random often ends around 128. People who reach 2048 are not faster. They keep the board in order, and they protect that order even when a tempting join appears elsewhere. One plan is enough for it.

## Why order matters
Two tiles join only when they are equal and next to each other. A big tile in the middle of the board has small ones all round it, and they get in the way for the rest of the game.

{{t_bad}}

Now look at a board with the same tiles in better places. The largest is in a corner and the rest run down in size beside it.

{{t_good}}

One more 16 turns this into a chain reaction: 16 and 16 make 32, 32 and 32 make 64, and so on along the edge. Joins like these clear half the board in a few swipes.

## The corner method
1. Choose a corner. Any of the four is fine. We use the bottom left here.
2. Swipe down and left as much as you can. These two directions press the large tiles into the corner.
3. Swipe right only when the bottom row is full. A full row cannot slide, so your largest tile stays where it is.
4. Treat up as an emergency exit. After an up swipe, a new small tile can appear in your corner, below the big one.

If you have to swipe up, swipe down again straight away. Most of the time the big tile falls back before anything takes its place.

## Build a snake
Along the bottom row, go from large to small. When that row is full, continue on the row above in the opposite direction, starting above the smallest tile. The order then bends like a snake, and each tile sits beside the next one it needs. You will not keep it perfect. Try to come back to it.

## Think before each swipe
Ask two questions. Will my largest tile move? Will this leave a small tile trapped between large ones? If either answer is yes, look for another direction. A join of two 4s is never worth a broken corner.

New tiles are a 2 about nine times out of ten, and otherwise a 4. So leave room for 2s near your small tiles, not beside your large ones.

## When the board gets crowded
- Join small tiles first. Space is worth more than points at this stage.
- Look for the swipe that makes two or more joins at once.
- Find the smallest tile that blocks two equal ones, and work on moving that single tile.
- If a big tile has slipped out of its corner, do not rush it back. Make space first, then rebuild next to it.

## How long does it take?
Each swipe adds about 2.2 to the total of all tiles on average. For the board to hold a 2048 tile you therefore need more than 900 swipes. At a calm pace that is about fifteen to twenty minutes, and nearly all of it is routine. Hurry causes most losses, so slow down when fewer than four squares are empty.

## Practise with Undo
On our [2048](/games/2048) page you can go back up to 50 moves. Use it to learn: when a swipe goes wrong, step back, try another direction and compare. After a few games, play one without Undo and see how far the habits carry you. And if you do make 2048, choose Keep going. The same method takes you to 4096."],
];
