// Eröffnungs-Bibliothek für den Schach-Coach.
// Jede Linie ist eine Zugfolge in SAN. «color» ist die Seite, die du spielst.
window.OPENINGS = [
  {
    id: 'ital', name: 'Italienisch (Giuoco Piano)', color: 'w',
    desc: 'Schnelle Entwicklung, der Läufer auf c4 zielt auf f7. Mit c3 und d3 baust du ruhig ein Zentrum auf und rochierst früh. Klare Pläne und wenig Theorie, ideal für 10 Minuten.',
    lines: [
      { id: 'ital1', name: 'Hauptlinie mit c3 und d3', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 Bb3 Ba7 h3', note: 'Plan: Sbd2–f1–g3, später d4. h3 verhindert ...Lg4.' },
      { id: 'ital2', name: 'Zweispringerspiel mit 4.d3', moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6 c3', note: 'Mit 4.d3 schützt du e4 und vermeidest die scharfen Linien nach 4.Sg5.' },
      { id: 'ital3', name: 'Falle 3...Sd4 erkennen', moves: 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxd4 exd4 O-O', note: 'Nie 4.Sxe5?? spielen, sonst kommt ...Dg5! mit Angriff auf g2. Einfach tauschen und rochieren.' }
    ]
  },
  {
    id: 'london', name: 'Londoner System', color: 'w',
    desc: 'Immer dieselbe Aufstellung: d4, Lf4, e3, Sf3, Ld3, c3 und Sbd2. Kaum Theorie, solide Stellung gegen fast alles. Gut, wenn du Zeit auf der Uhr sparen willst.',
    lines: [
      { id: 'lon1', name: 'Gegen 1...d5', moves: 'd4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6 Bg3 O-O Bd3 c5 c3 Nc6 Nbd2', note: 'Lg3 nimmt den Abtausch mit ...Ld6 die Kraft. Plan: Se5, f4, Angriff am Königsflügel.' },
      { id: 'lon2', name: 'Gegen den Königsinder-Aufbau', moves: 'd4 Nf6 Bf4 g6 Nf3 Bg7 e3 O-O Be2 d6 h3', note: 'h3 gibt dem Läufer auf f4 ein Rückzugsfeld auf h2 und verhindert ...Sh5 oder ...Lg4.' },
      { id: 'lon3', name: 'Gegen frühes ...c5 und ...Db6', moves: 'd4 d5 Bf4 c5 e3 Nc6 c3 Qb6 Qb3 c4 Qc2', note: 'Gegen ...Db6 deckst du b2 mit Db3. Nach ...c4 geht die Dame nach c2 und zielt auf h7.' }
    ]
  },
  {
    id: 'alapin', name: 'Alapin gegen Sizilianisch (2.c3)', color: 'w',
    desc: 'Statt viel Theorie im offenen Sizilianer spielst du 2.c3 und baust mit d4 ein Zentrum auf. Einfach zu lernen und gut im Schnellschach.',
    lines: [
      { id: 'ala1', name: '2...d5', moves: 'e4 c5 c3 d5 exd5 Qxd5 d4 Nf6 Nf3 Bg4 Be2 e6 O-O Nc6 h3', note: 'Die schwarze Dame steht früh im Zentrum. Entwickle normal und frage den Läufer mit h3.' },
      { id: 'ala2', name: '2...Sf6', moves: 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6 Bc4', note: 'Mit e5 jagst du den Springer. Lc4 greift ihn auf d5 sofort wieder an.' },
      { id: 'ala3', name: '2...e6', moves: 'e4 c5 c3 e6 d4 d5 exd5 exd5 Nf3 Nc6 Be2', note: 'Schwarz bekommt einen isolierten d-Bauern. Blockiere später das Feld d4.' }
    ]
  },
  {
    id: 'vorst', name: 'Gegen Französisch, Caro-Kann und Skandinavisch', color: 'w',
    desc: 'Gegen 1...e6 und 1...c6 schiebst du mit e5 vor und gewinnst Raum. Gegen 1...d5 nimmst du und entwickelst mit Tempo gegen die Dame.',
    lines: [
      { id: 'vor1', name: 'Französisch: Vorstoss', moves: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3', note: 'a3 bereitet b4 vor und hält die Bauernkette d4–e5 stabil.' },
      { id: 'vor2', name: 'Caro-Kann: Vorstoss (Short-System)', moves: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3', note: 'Ruhige Entwicklung. Le3 deckt d4, danach folgt Rochade und c3 oder c4.' },
      { id: 'vor3', name: 'Skandinavisch: 3.Sc3', moves: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5 Bd2 e6', note: 'Jeder Angriff auf die Dame gewinnt dir Entwicklung. Plan: De2 oder Se5 und lange Rochade.' },
      { id: 'vor4', name: 'Skandinavisch: 2...Sf6', moves: 'e4 d5 exd5 Nf6 d4 Nxd5 Nf3 g6 c4 Nb6 Nc3', note: 'Mit c4 vertreibst du den Springer und bekommst ein grosses Zentrum.' }
    ]
  },
  {
    id: 'caro', name: 'Caro-Kann', color: 'b',
    desc: 'Solide Antwort auf 1.e4: erst c6, dann d5. Der helle Läufer kommt nach f5 oder g4, bevor du e6 spielst. Wenige Schwächen, gut für sichere Partien.',
    lines: [
      { id: 'car1', name: 'Klassisch 4...Lf5', moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7', note: 'Weiss jagt den Läufer mit h4–h5. Er bleibt auf h7 gut stehen.' },
      { id: 'car2', name: 'Vorstoss 3.e5', moves: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5', note: 'Erst Lf5, dann e6 und c5: Du greifst die weisse Bauernkette an der Basis an.' },
      { id: 'car3', name: 'Abtauschvariante', moves: 'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4 Qb3 Qd7', note: 'Gegen Db3 deckst du b7 mit Dd7. Plan: e6, Ld6 und Minoritätsangriff mit b5–b4.' },
      { id: 'car4', name: 'Zweispringer 2.Sc3', moves: 'e4 c6 Nc3 d5 Nf3 Bg4 h3 Bxf3 Qxf3 e6', note: 'Du gibst das Läuferpaar, bekommst aber eine sehr solide Stellung.' }
    ]
  },
  {
    id: 'e5', name: '1...e5 gegen 1.e4', color: 'b',
    desc: 'Klassisch und gesund: e5, Sc6, Entwicklung und schnelle Rochade. Du lernst die wichtigsten Antworten gegen Italienisch, Spanisch und Schottisch und wehrst das Schäfermatt ab.',
    lines: [
      { id: 'e51', name: 'Gegen Italienisch', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O', note: 'Spiegelbildliche Entwicklung. Später ...a6 und ...La7, damit der Läufer nicht mit d4 angegriffen wird.' },
      { id: 'e52', name: 'Gegen Spanisch', moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3', note: 'Geschlossenes Spanisch: Halte e5 fest und spiele später ...Sa5 und ...c5.' },
      { id: 'e53', name: 'Gegen Schottisch', moves: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5 c4', note: 'Nach ...De7 muss Weiss e5 halten. Als Nächstes kommt ...La6 oder ...Sb6.' },
      { id: 'e54', name: 'Schäfermatt abwehren', moves: 'e4 e5 Bc4 Nc6 Qh5 g6 Qf3 Nf6', note: 'Dh5 und Lc4 zielen auf f7. g6 vertreibt die Dame, Sf6 deckt f7 und entwickelt.' }
    ]
  },
  {
    id: 'skandi', name: 'Skandinavisch', color: 'b',
    desc: 'Gegen 1.e4 öffnest du sofort mit d5. Mit Da5, c6 und Lf5 bekommst du schnell eine klare und solide Stellung.',
    lines: [
      { id: 'ska1', name: 'Hauptlinie 3...Da5', moves: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5 Bd2 e6', note: 'Die Dame steht auf a5 sicher. c6 gibt ihr ein Rückzugsfeld auf c7.' },
      { id: 'ska2', name: 'Gegen 3.Sf3', moves: 'e4 d5 exd5 Qxd5 Nf3 Bg4 Be2 Nc6 d4 O-O-O', note: 'Lg4 und Sc6 setzen d4 unter Druck. Nach der langen Rochade steht dein Turm sofort auf der d-Linie.' }
    ]
  },
  {
    id: 'qgd', name: 'Damengambit abgelehnt (gegen 1.d4)', color: 'b',
    desc: 'Gegen 1.d4 stellst du dich mit d5 und e6 solide auf: Sf6, Le7, Rochade, später ...c5 oder ...b6 mit Lb7.',
    lines: [
      { id: 'qgd1', name: 'Hauptlinie mit 4.Lg5', moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6', note: 'Tartakower: Der helle Läufer kommt nach b7, später befreit ...c5.' },
      { id: 'qgd2', name: 'Gegen den Londoner', moves: 'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3 O-O Bd3', note: 'Tausch den Läufer auf f4 möglichst ab. Plan: ...De7, ...e5.' },
      { id: 'qgd3', name: 'Gegen 2.Sf3 und Lf4', moves: 'd4 d5 Nf3 Nf6 c4 e6 Nc3 Be7 Bf4 O-O e3 c5', note: 'Mit ...c5 greifst du das Zentrum an, bevor Weiss es festigt.' }
    ]
  }
];
