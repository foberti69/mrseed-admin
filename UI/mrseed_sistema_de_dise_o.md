---
name: "MrSeed — Agro-Tech & Modern Botanical"
description: "Sistema de diseño botánico limpio y técnico para la tienda argentina de semillas, sustratos y cultivo indoor MrSeed."
---

## Overview

MrSeed combina la precisión de un laboratorio botánico moderno con la cercanía de un growshop argentino confiable. La estética **Agro-Tech & Modern Botanical** prioriza la claridad técnica, el espacio en blanco generoso y la legibilidad de datos agronómicos (porcentajes de THC, tiempos de floración, precios en ARS y trazabilidad INASE).

El público objetivo incluye cultivadores iniciales y avanzados en Argentina que buscan genéticas certificadas, comparación rápida de especificaciones y compra discreta. La interfaz transmite confianza, orden científico y frescura natural sin recurrir a saturación visual ni adornos innecesarios.

## Colors

La paleta parte del verde bosque profundo para acciones principales y jerarquía de marca, equilibrado con verde brote para indicadores de verificación y estado botánico, y terracota terroso reservado para descuentos por transferencia y alertas cálidas. Los fondos claros en tono papel botánico (`#F9FAF8`) y gris salvia sutil (`#EEF2EE`) separan las fichas técnicas de las tarjetas blancas (`#FFFFFF`) sin bordes pesados.

- **Primary (`#184D38`):** Verde bosque profundo para botones principales, encabezados activos y barras de proporción Sativa.
- **Secondary (`#68B92E`):** Verde brote lima para acentos botánicos, barras Índica y señales de verificación.
- **Tertiary (`#C86D3B`):** Terracota terroso reservado para etiquetas de descuento (20% OFF Transferencia) y acentos cálidos.
- **Surfaces (`#F9FAF8`, `#FFFFFF`, `#EEF2EE`):** Fondo principal luminoso, tarjetas limpias y bloques de datos agronómicos en gris salvia.

```yaml
colors:
  primary: "#184D38"
  on-primary: "#FFFFFF"
  primary-container: "#DCE5DE"
  on-primary-container: "#002114"
  secondary: "#68B92E"
  on-secondary: "#0A2000"
  secondary-container: "#CFFFA9"
  on-secondary-container: "#173800"
  tertiary: "#C86D3B"
  on-tertiary: "#341100"
  tertiary-container: "#FFEDE6"
  on-tertiary-container: "#793101"
  surface: "#F9FAF8"
  surface-card: "#FFFFFF"
  surface-sage: "#EEF2EE"
  on-surface: "#1C2420"
  on-surface-muted: "#404944"
  outline: "#C0C9C2"
  outline-subtle: "#DCE5DE"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
```

## Typography

Se utiliza una estrategia tipográfica dual: **Plus Jakarta Sans** aporta personalidad moderna y geométrica en títulos, nombres de genéticas y encabezados de sección, mientras que **Inter** garantiza máxima legibilidad numérica y tabular en precios en ARS, porcentajes de THC/CBD, semanas de floración y tablas agronómicas.

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.25px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.25px
```

## Layout & Spacing

El sistema emplea una grilla fluida centrada de ancho máximo `1280px` para escritorio con márgenes laterales de `24px` (`32px` en pantallas amplias) y 12 columnas con `gap` de `24px`. En vistas de catálogo se despliegan grillas de 4 columnas para tarjetas de producto y 3 columnas para el mega-menú de bancos. En móviles (`< 768px`), las grillas colapsan a 1 o 2 columnas y la ficha técnica pasa a una sola columna apilada.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

La jerarquía visual se construye mediante contraste tonal entre el fondo `#F9FAF8`, las tarjetas `#FFFFFF` y los bloques técnicos `#EEF2EE`, complementado con sombras botánicas sutiles (`0 4px 20px -2px rgba(24, 77, 56, 0.06)`) y bordes finos de baja opacidad (`#DCE5DE`). El mega-menú desplegable utiliza una elevación superior (`0 16px 40px -8px rgba(28, 36, 32, 0.12)`) para separarse claramente del contenido inferior sin recurrir a desenfoques pesados.

## Shapes

Las formas combinan precisión técnica con suavidad orgánica: las tarjetas de producto y contenedores principales usan un radio amplio de `16px`, los botones y selectores usan `10px`, las tablas agronómicas y bloques de datos usan `12px`, y las etiquetas o filtros tipo píldora usan redondeo completo (`9999px`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Las transiciones son rápidas, limpias y sobrias. Los cambios de estado en botones, píldoras de filtro y selectores de blíster responden de forma inmediata, mientras que la apertura de menús desplegables y tarjetas utiliza una curva de desaceleración suave sin bucles decorativos.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tono:** Claro, técnico, cercano y argentino (voseo sutil en llamadas a la acción secundarias o mensajes informativos, español rioplatense neutro en etiquetas de interfaz).
- **Mayúsculas:** Tipo oración en títulos, botones y pestañas; siglas técnicas siempre en mayúsculas (`INASE`, `THC`, `CBD`, `ARS`, `OFF`).
- **Precios y unidades:** Formato argentino con signo pesos y punto como separador de miles (`$63.200 ARS`, `$50.560`), semanas abreviadas como `sem`, producción en `g/m²` o `g/planta`.
- **Acciones:** Verbos claros orientados al resultado (`Ver Ficha Técnica`, `Agregar al Carrito`, `Explorar Genéticas`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
