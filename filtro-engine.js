'use strict';

// Original trademark-safe party fill-in-the-blank card game: "Cartas Sin Filtro"
const PROMPT_CARDS = [
  'Lo que realmente arruinó la cena familiar fue ___.',
  'Mi excusa favorita para llegar tarde al trabajo es ___.',
  'En el próximo parche del universo, deberían eliminar ___.',
  'Lo último que esperas encontrar debajo de la cama es ___.',
  'La verdadera razón por la que los dinosaurios se extinguieron fue ___.',
  'Si pudiera volver al pasado, definitivamente llevaría ___.',
  'Mi historial de búsqueda está lleno de ___.',
  'El secreto para sobrevivir una reunión de tres horas es ___.',
  'Lo primero que haría si ganara la lotería sería comprar ___.',
  'En mi currículum puse "experto en ___".',
  'La regla número uno de la casa es: prohibido ___.',
  'Mi terapia de los domingos consiste en ___.',
  'Nadie habla de eso, pero en realidad el Wi-Fi funciona gracias a ___.',
  'Cuando me preguntan cuál es mi talento oculto, siempre digo ___.',
  'El próximo gran éxito en Netflix se titulará: "Historia de ___".',
  'En el grupo de WhatsApp de la familia siempre terminan mandando ___.',
  'Lo más incómodo de una primera cita es hablar de ___.',
  'La abuela se puso seria cuando alguien mencionó ___.',
  'Para pasar el examen final, tuve que recurrir a ___.',
  'Mi mascota definitivamente me juzga cuando hago ___.',
  'Lo que nadie te dice sobre ser adulto es que todo gira en torno a ___.',
  'En la fiesta de cumpleaños no faltó la piñata ni ___.',
  'Si mi vida tuviera un tráiler, empezaría con una toma dramática de ___.',
  'El GPS me mandó por el peor camino posible solo para mostrarme ___.',
  'Cuando se va la luz, en esta casa lo primero que buscamos es ___.',
  'Un verdadero amigo nunca te niega ___.',
  'El ingrediente secreto de la receta de la casa es ___.',
  'Lo que me mantiene despierto a las 3 de la mañana es ___.',
  'En la próxima olimpiada deberían incluir una competencia de ___.',
  'La única cosa peor que un lunes por la mañana es ___.'
];

const ANSWER_CARDS = [
  'Un gato con cara de jefe enojado.',
  'Mandar un audio de 5 minutos.',
  'El wifi del vecino.',
  'Un tupper sin tapa.',
  'Decir "ya voy saliendo" todavía en pijama.',
  'La contraseña anotada en un papelito.',
  'Un grupo de WhatsApp silenciado para siempre.',
  'Comer pizza fría en el desayuno.',
  'Un tutorial de YouTube a las 2 a.m.',
  'Fingir que entiendes el chiste.',
  'La chancleta voladora.',
  'Un emoji fuera de contexto.',
  'El cargador que solo funciona en un ángulo.',
  'Una reunión que pudo ser un correo.',
  'Quedarse sin batería en el peor momento.',
  'El primo que se cree DJ.',
  'Prometer que el lunes empiezo el gimnasio.',
  'Una siesta de "15 minutos" que dura 3 horas.',
  'Hablar solo mientras cocinas.',
  'El autocorrector traicionero.',
  'Una empanada recién salida.',
  'Buscar las gafas mientras las llevas puestas.',
  'Reírse en un momento totalmente serio.',
  'Un meme de hace cinco años.',
  'Pagar el envío más caro que el producto.',
  'Dejar todo para el último día.',
  'El sonido de Windows al iniciar.',
  'Un café lo suficientemente fuerte para despertar a los ancestros.',
  'Olvidar por qué entraste a la habitación.',
  'Hacer contacto visual con el perro.',
  'El modo avión.',
  'Una silla que solo sirve para acumular ropa.',
  'Responder "jaja sí" sin haber escuchado nada.',
  'Un boleto de lotería vencido.',
  'Dormirse con la serie puesta.',
  'Una planta de plástico que igual se ve triste.',
  'El tío contando la misma anécdota desde 2004.',
  'Un paraguas roto en plena tormenta.',
  'La última porción de torta.',
  'Escuchar un spoiler antes de ver el capítulo.',
  'Un pantalón que todavía "quizás me quede".',
  'Abrir 47 pestañas en el navegador.',
  'La alarma puesta a las 6:00, 6:05, 6:10 y 6:15.',
  'El botón de "recordármelo más tarde".',
  'Un secreto que ya sabe todo el mundo.',
  'Una factura que no quieres abrir.',
  'Cantarse en la ducha como si fuera concierto.',
  'El primo que pregunta por la novia.',
  'Un café frío olvidado en el escritorio.',
  'Llegar temprano y sentir que algo salió mal.',
  'Una explicación demasiado larga para una mentira simple.',
  'El último papel del rollo.',
  'Un mensaje borrado "para todos".',
  'Una dieta que duró hasta el almuerzo.',
  'El modo oscuro en absolutamente todo.',
  'Un perro que se cree humano.',
  'La frase "nosotros te llamamos".',
  'Un sticker con tu propia cara.',
  'Aplaudir cuando aterriza el avión.',
  'Querer salir y arrepentirse apenas te vistes.'
];

const AVATAR_COLORS = ['#fb7185', '#38bdf8', '#34d399', '#fbbf24', '#c084fc', '#fb923c', '#2dd4bf', '#a3e635'];

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

class FiltroGame {
  constructor(playersInput, targetPoints = 5) {
    this.targetPoints = Math.max(3, Math.min(10, Number(targetPoints) || 5));
    this.promptDeck = shuffle([...PROMPT_CARDS]);
    this.answerDeck = shuffle(ANSWER_CARDS.map((text, idx) => ({ id: `a_${idx + 1}`, text })));
    this.usedAnswers = [];
    this.roundNumber = 1;
    this.czarIndex = 0;
    this.phase = 'submitting'; // 'submitting' | 'judging' | 'round_end' | 'finished'
    this.currentPrompt = this.drawPrompt();
    this.submissions = []; // [{ playerId, playerName, cardId, text }]
    this.lastRoundWinner = null;
    this.winnerId = null;
    this.logs = [];

    const orderedPlayers = shuffle([...playersInput]);
    this.players = orderedPlayers.map((p, idx) => {
      const hand = [];
      for (let i = 0; i < 7; i++) hand.push(this.drawAnswer());
      return {
        id: p.id,
        name: p.name,
        isBot: Boolean(p.isBot),
        color: p.color || AVATAR_COLORS[idx % AVATAR_COLORS.length],
        score: 0,
        hand
      };
    });

    this.addLog(`🃏 ¡Comienza Cartas Sin Filtro! Meta: ${this.targetPoints} pts. Juez: ${this.currentCzar.name}.`, 'turn');
    this.addLog(`🎲 Orden aleatorio de turnos: ${this.players.map((p) => p.name).join(' → ')}.`, 'turn');
  }

  get currentCzar() {
    return this.players[this.czarIndex];
  }

  getPlayer(id) {
    return this.players.find((p) => p.id === id);
  }

  addLog(text, type = 'info') {
    this.logs.push({ id: this.logs.length + 1, text, type, ts: Date.now() });
    if (this.logs.length > 60) this.logs.shift();
  }

  drawPrompt() {
    if (this.promptDeck.length === 0) this.promptDeck = shuffle([...PROMPT_CARDS]);
    return this.promptDeck.pop();
  }

  drawAnswer() {
    if (this.answerDeck.length === 0) {
      this.answerDeck = shuffle(this.usedAnswers.length > 0
        ? this.usedAnswers.splice(0)
        : ANSWER_CARDS.map((text, idx) => ({ id: `a_r_${Date.now()}_${idx}`, text })));
    }
    return this.answerDeck.pop();
  }

  submitCard(playerId, cardId) {
    if (this.phase !== 'submitting') throw new Error('No es fase de enviar cartas.');
    if (this.currentCzar.id === playerId) throw new Error('El Juez no envía carta esta ronda.');
    const p = this.getPlayer(playerId);
    if (!p) throw new Error('Jugador no encontrado.');
    if (this.submissions.some((s) => s.playerId === playerId)) {
      throw new Error('Ya enviaste tu carta esta ronda.');
    }

    const idx = p.hand.findIndex((c) => c.id === cardId);
    if (idx === -1) throw new Error('Esa carta no está en tu mano.');
    const [card] = p.hand.splice(idx, 1);
    this.usedAnswers.push(card);
    this.submissions.push({
      playerId,
      playerName: p.name,
      cardId: card.id,
      text: card.text
    });

    // Refill player hand back to 7
    p.hand.push(this.drawAnswer());

    const needed = this.players.length - 1;
    if (this.submissions.length >= needed) {
      shuffle(this.submissions);
      this.phase = 'judging';
      this.addLog(`⚖️ Todas las respuestas llegaron. ${this.currentCzar.name} elige la más graciosa.`, 'turn');
    }
  }

  pickWinner(czarId, cardId) {
    if (this.phase !== 'judging') throw new Error('No es fase de votación.');
    if (this.currentCzar.id !== czarId) throw new Error('Solo el Juez puede elegir la ganadora.');
    const chosen = this.submissions.find((s) => s.cardId === cardId);
    if (!chosen) throw new Error('Respuesta inválida.');

    const winner = this.getPlayer(chosen.playerId);
    if (winner) winner.score += 1;

    this.lastRoundWinner = {
      round: this.roundNumber,
      playerId: chosen.playerId,
      playerName: chosen.playerName,
      playerColor: winner ? winner.color : '#fde047',
      prompt: this.currentPrompt,
      text: chosen.text
    };

    this.addLog(`🏆 Ronda ${this.roundNumber}: ganó ${chosen.playerName} con "${chosen.text}"`, 'bonus');

    if (winner && winner.score >= this.targetPoints) {
      this.phase = 'finished';
      this.winnerId = winner.id;
      this.addLog(`🎉 ¡${winner.name} ganó la partida con ${winner.score} puntos!`, 'bonus');
    } else {
      this.phase = 'round_end';
    }
  }

  nextRound() {
    if (this.phase !== 'round_end') return;
    this.roundNumber++;
    this.czarIndex = (this.czarIndex + 1) % this.players.length;
    this.currentPrompt = this.drawPrompt();
    this.submissions = [];
    this.phase = 'submitting';
    this.addLog(`➡️ Ronda ${this.roundNumber}. Nuevo Juez: ${this.currentCzar.name}.`, 'turn');
  }

  takeBotSubmissions() {
    if (this.phase !== 'submitting') return false;
    let acted = false;
    for (const p of this.players) {
      if (!p.isBot || p.id === this.currentCzar.id) continue;
      if (this.submissions.some((s) => s.playerId === p.id)) continue;
      if (p.hand.length > 0) {
        const ranked = p.hand
          .map((c) => ({ c, w: Math.min(40, c.text.length) * 0.4 + Math.random() * 22 }))
          .sort((a, b) => b.w - a.w);
        this.submitCard(p.id, ranked[0].c.id);
        acted = true;
      }
    }
    return acted;
  }

  takeBotJudge() {
    if (this.phase !== 'judging' || !this.currentCzar.isBot) return false;
    if (this.submissions.length === 0) return false;
    const scored = this.submissions.map((s) => {
      const pl = this.getPlayer(s.playerId);
      const varietyBonus = pl ? Math.max(0, 4 - pl.score) * 3 : 0;
      return { s, w: Math.min(35, s.text.length) * 0.35 + varietyBonus + Math.random() * 24 };
    }).sort((a, b) => b.w - a.w);
    this.pickWinner(this.currentCzar.id, scored[0].s.cardId);
    return true;
  }

  getStateFor(viewerId) {
    const isCzar = this.currentCzar.id === viewerId;
    const showAuthors = this.phase === 'round_end' || this.phase === 'finished';
    const visibleSubmissions = this.submissions.map((s) => ({
      cardId: s.cardId,
      text: s.text,
      playerId: showAuthors ? s.playerId : null,
      playerName: showAuthors ? s.playerName : null,
      isMine: s.playerId === viewerId
    }));

    return {
      phase: this.phase,
      roundNumber: this.roundNumber,
      targetPoints: this.targetPoints,
      currentPrompt: this.currentPrompt,
      czarId: this.currentCzar.id,
      isCzar,
      hasSubmitted: this.submissions.some((s) => s.playerId === viewerId),
      submittedCount: this.submissions.length,
      neededCount: Math.max(0, this.players.length - 1),
      submissions: this.phase === 'submitting' ? [] : visibleSubmissions,
      lastRoundWinner: this.lastRoundWinner,
      winnerId: this.winnerId,
      logs: this.logs.slice(-30),
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        color: p.color,
        score: p.score,
        isCzar: p.id === this.currentCzar.id,
        hasSubmitted: this.submissions.some((s) => s.playerId === p.id),
        hand: p.id === viewerId ? p.hand : null
      }))
    };
  }
}

module.exports = {
  FiltroGame,
  AVATAR_COLORS
};
