const character = (name) => String(name || '').replace(/\s*\((?:SSR|SR|R)\)\s*$/i, '').normalize('NFKD')
  .replace(/[^a-z0-9]/gi, '').toLowerCase();

export function getCmDeckPreview(recipe, cards, ownedCards, uma, mode = 'inventory') {
  const byId = new Map(cards.map((card) => [card.id, card]));
  const ownedById = new Map(ownedCards.map((card) => [card.cardId, card]));
  const trainee = character(uma?.name);
  const options = recipe.slots.map((slot) => slot.cards.flatMap((id, rank) => {
    const card = byId.get(id);
    const actor = character(card?.name);
    return card && card.server === 'global' && actor !== trainee ? [{ card, rank, actor, owned: ownedById.get(id) }] : [];
  }));
  let best = null;
  let bestScore = -Infinity;
  const sketch = [];
  const used = new Set();
  function choose(index, score) {
    if (index === options.length) {
      if (score > bestScore) { bestScore = score; best = [...sketch]; }
      return;
    }
    for (const item of options[index]) {
      if (used.has(item.actor)) continue;
      used.add(item.actor);
      sketch.push(item);
      const priority = mode === 'inventory' && item.owned ? 100 : 0;
      choose(index + 1, score + 1000 + priority - item.rank);
      sketch.pop();
      used.delete(item.actor);
    }
    sketch.push(null);
    choose(index + 1, score);
    sketch.pop();
  }
  choose(0, 0);
  const borrow = best.findIndex((item) => item && !item.owned && item.card.cardType === 'Group');
  const borrowIndex = borrow < 0 ? best.findIndex((item) => item && !item.owned) : borrow;
  const rows = best.map((item, i) => {
    const others = new Set(best.flatMap((choice,j) => choice && i !== j ? [choice.actor] : []));
    const alternatives = options[i].filter((candidate) => candidate.card.id !== item?.card.id && !others.has(candidate.actor));
    return { ...item, label: recipe.slots[i].label, alternatives,
      status: item?.owned ? 'owned' : !item ? 'empty' : i === borrowIndex ? 'loan' : 'missing' };
  });
  return {
    rows,
    ownedCount: rows.filter((row) => row.status === 'owned').length,
    missingCount: rows.filter((row) => row.status === 'missing' || row.status === 'empty').length,
    loanCount: rows.filter((row) => row.status === 'loan').length,
  };
}
