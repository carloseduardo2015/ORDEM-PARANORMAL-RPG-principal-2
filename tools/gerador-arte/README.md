# Gerador de arte (opcional)

As artes de `public/arte/` (relíquias dos elementos, olho, crachás e placas) e as texturas de
`public/fundo/` (papel, couro, grão) foram geradas por estes scripts. Eles **não** são usados em produção,
só servem se você quiser mudar uma cor, material ou símbolo e gerar de novo.

Requisitos: Python 3, `numpy` e `pillow` (só para as texturas).

```bash
cd tools/gerador-arte
python3 elementos.py   # sangue, morte, energia, conhecimento, medo, sombra
python3 olho.py        # olho.svg
python3 placas.py      # av-*.svg (crachás) e b-*.svg (faixas dos módulos)
python3 extras.py      # selo.svg, circulo.svg, hero.svg e icon-192/512.png (PNG exige playwright)
python3 texgen.py ../../public/fundo   # papel.jpg, couro.jpg, grao.png
```

- `relic.py` é o motor: material (filtro SVG) + glifo entalhado + iluminação com relevo + brilho do sulco.
- `mats.py` guarda os materiais (ferro, osso, pedra, madeira queimada, metal escovado, couro, chapa pintada).
- Cada glifo desenha em canais: **R** = profundidade do entalhe, **G** = luz que vaza, **B** = preenchimento (sangue, tinta, vazio).
