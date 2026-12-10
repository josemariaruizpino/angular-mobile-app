# Actualizador automático de Riftbound (`update_riftbound.py`)

Script en Python 3 **sin dependencias externas** (solo librería estándar) para mantener actualizado `src/app/core/data/riftbound-decks.json` sin gastar tokens ni hacer búsquedas manuales.

## Comandos rápidos (npm)

```bash
# 1. Ver tabla de cobertura actual de campeones y enfrentamientos
npm run riftbound:report

# 2. Sincronizar recíprocos y asegurar mínimo 10 enfrentamientos por campeón
npm run riftbound:enrich

# 3. Scrapear las URLs de scripts/riftbound_sources.json + enriquecer matriz + validar JSON
npm run riftbound:update
```

## Importar una guía concreta desde internet

Si encuentras una guía nueva para cualquier campeón (CardsRealm, RiftMana, Riftbound.gg, blogs, etc.):

```bash
python3 scripts/update_riftbound.py \
  --deck nasus-curator-of-the-sands \
  --url "https://ejemplo.com/guia-nasus"
```

Para sobrescribir enfrentamientos existentes de ese campeón con los de la guía nueva, añade `--overwrite`. Para probar sin modificar el JSON, añade `--dry-run`.

## Añadir fuentes permanentes

Edita `scripts/riftbound_sources.json` y añade URLs bajo el `slug` de cada campeón. La próxima vez que lances `npm run riftbound:update`, las descargará en paralelo y fusionará los enfrentamientos nuevos validando el esquema antes de guardar.
