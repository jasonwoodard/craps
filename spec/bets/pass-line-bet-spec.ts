import { PassLineBet } from "../../src/bets/pass-line-bet";
import { TableMaker } from "../table-maker/table-maker";
import { ComeBet } from "../../src/bets/come-bet";

describe("PassLineBet", () => {
  it("should pay pass line only bets", () => {
    let bets = [1, 10, 15, 20];
    let testBets = function(betAmount: number) {
      let table = TableMaker.getTable().value();
      let passLineBet = new PassLineBet(betAmount, "player1");
      passLineBet.oddsAmount = 0;
      passLineBet.win(table);
      expect(passLineBet.payOut).toBe(betAmount);
    };
    bets.forEach(testBets);
  });

  it("should indicate okToPlace only when the point is off", () => {
    let table = TableMaker.getTable()
      .withPoint(10)
      .value();
    expect(PassLineBet.isOkayToPlace(table)).toBe(false);

    table = TableMaker.getTable().value();
    expect(PassLineBet.isOkayToPlace(table)).toBe(true);
  });

  it("should compute odds payout based on point", () => {
    let betAmount = 10;
    let oddsAmount = 20;

    let testOddsPay = function(point: number, payOut: number) {
      let bet = new PassLineBet(betAmount, "player1");
      let table = TableMaker.getTable()
        .withPoint(point)
        .value();
      bet.oddsAmount = oddsAmount;
      expect(PassLineBet.computeOddsPayout(bet, table)).toBe(payOut);
    };

    // 6:5 odds payout.
    testOddsPay(6, 24);
    testOddsPay(8, 24);

    // 3:2 odds payout.
    testOddsPay(5, 30);
    testOddsPay(9, 30);

    // 2:1 odds payout.
    testOddsPay(4, 40);
    testOddsPay(10, 40);
  });

  // Breakage: when true odds are not a whole dollar, the house pays the true
  // amount rounded DOWN to the dollar — it does not round the wager down
  // first. $15 odds on a 5 pays $22 (true $22.50), not $21.
  it("should round odd-dollar odds payouts down to the dollar, not the wager", () => {
    let testOddsPay = function(point: number, oddsAmount: number, payOut: number) {
      let bet = new PassLineBet(15, "player1");
      let table = TableMaker.getTable()
        .withPoint(point)
        .value();
      bet.oddsAmount = oddsAmount;
      expect(PassLineBet.computeOddsPayout(bet, table)).toBe(payOut);
    };

    // 3:2 on odd-dollar odds ($15-table 1x / 3x / 5x).
    testOddsPay(5, 15, 22);   // true 22.50
    testOddsPay(9, 45, 67);   // true 67.50
    testOddsPay(5, 75, 112);  // true 112.50

    // 6:5 on odds that are not a multiple of $5.
    testOddsPay(6, 18, 21);   // true 21.60
    testOddsPay(8, 12, 14);   // true 14.40

    // Whole-dollar cases are unchanged.
    testOddsPay(9, 30, 45);
    testOddsPay(6, 75, 90);
    testOddsPay(4, 15, 30);
  });

  it("should payout for a 6 or 8", () => {
    let bet = new PassLineBet(10, "player1");
    let table = TableMaker.getTable()
      .withPoint(6)
      .value();
    bet.point = 6;
    bet.oddsAmount = 20;
    bet.win(table);
    expect(bet.payOut).toBe(10 + 24);

    bet.point = 8;
    table.currentPoint = 8;
    bet.win(table);
    expect(bet.payOut).toBe(10 + 24);
  });

  it("should payout for a 5 or 9", () => {
    let bet = new PassLineBet(10, "player1");
    let table = TableMaker.getTable()
      .withPoint(5)
      .value();
    bet.point = 5;
    bet.oddsAmount = 20;
    bet.win(table);
    expect(bet.payOut).toBe(10 + 30);

    bet.point = 9;
    table.currentPoint = 9;
    bet.win(table);
    expect(bet.payOut).toBe(10 + 30);
  });

  it("should payout for a 4 or 10", () => {
    let bet = new PassLineBet(10, "player1");
    let table = TableMaker.getTable()
      .withPoint(10)
      .value();
    bet.point = 4;
    bet.oddsAmount = 20;
    bet.win(table);
    expect(bet.payOut).toBe(10 + 40);

    table.currentPoint = 10;
    bet.point = 10;
    bet.win(table);
    expect(bet.payOut).toBe(10 + 40);
  });

  it("should zero out a bet when loses", () => {
    let bet = new PassLineBet(10, "player1");
    bet.lose();
    expect(bet.amount).toBe(0);
    expect(bet.oddsAmount).toBe(0);
  });

  it("should NOT payout odds on a comeout win (point is off)", () => {
    let bet = new PassLineBet(10, "player1");
    let table = TableMaker.getTable().value();
    bet.oddsAmount = 20;
    bet.win(table);
    // Point is OFF on comeout, so odds don't pay
    expect(bet.payOut).toBe(10);
  });

  it("should pay even money on 7/11", () => {
    let table = TableMaker.getTable().value();
    let bet = new PassLineBet(10, "player");
    bet.win(table);

    expect(bet.payOut).toBe(10);
  });

  describe("isEqual", () => {
    it("should find the same bet isEqual", () => {
      let player = "player1";
      let bet = new PassLineBet(10, player);
      let anotherBet = new PassLineBet(10, player);
      expect(bet.isEqual(anotherBet)).toBe(true);

      // Different player
      anotherBet.player = "someOtherPlayer";
      expect(bet.isEqual(anotherBet)).toBe(false);

      // Different amounts
      anotherBet.player = player;
      anotherBet.amount = 1;
      expect(bet.isEqual(anotherBet)).toBe(false);

      // Different points
      anotherBet.amount = 10;
      anotherBet.point = 5;
      expect(bet.isEqual(anotherBet)).toBe(false);

      // Different types of bet
      anotherBet = new ComeBet(10, player);
      expect(bet.isEqual(anotherBet)).toBe(false);
    });

    it("should not find equal if odds are different", () => {
      let player = "player1";
      let bet = new PassLineBet(10, player);
      bet.point = 5;
      bet.oddsAmount = 100;
      let anotherBet = new PassLineBet(10, player);
      anotherBet.point = 5;
      anotherBet.oddsAmount = 30;
      expect(bet.isEqual(anotherBet)).toBe(false);
    });
  });
});
