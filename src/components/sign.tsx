/** L'enseigne lumineuse de la salle, retracée au trait d'après le néon réel. */
const STROKES = [
  'M755 655C735 720 590 1160 570 1225',
  'M612 905C560 870 525 800 525 735C525 640 610 582 715 582C830 582 925 650 955 735C985 830 980 920 935 1010C890 1100 800 1200 715 1240C660 1258 632 1240 633 1200C636 1120 760 1010 870 960C900 946 930 938 950 932',
  'M1095 925C1050 905 990 950 988 1015C988 1065 1040 1070 1068 1020C1085 985 1095 950 1100 922C1085 985 1078 1058 1108 1055C1132 1052 1152 1000 1172 922',
  'M1172 922C1160 965 1150 1010 1140 1052C1160 990 1195 915 1225 920C1250 925 1230 1000 1224 1050C1240 1000 1265 950 1288 960C1312 972 1285 1045 1342 1036',
  'M1340 785L1330 850L1316 853',
  'M1410 945C1375 945 1362 1000 1368 1035C1378 1080 1425 1075 1436 1010C1442 970 1430 945 1410 945Z',
  'M1478 945C1465 990 1452 1060 1482 1058C1508 1055 1520 1000 1530 950C1520 995 1512 1056 1540 1056C1560 1054 1575 1010 1588 962',
  'M1588 962C1575 1010 1565 1070 1595 1068C1612 1065 1622 1030 1630 1000',
  'M1582 918L1577 942',
]
const TIME = [.35, .95, .45, .5, .12, .3, .4, .22, .08]
export function Sign({ className = '', lit = false, draw = false, delay = 0, width = 17 }: { className?: string; lit?: boolean; draw?: boolean; delay?: number; width?: number }) {
  let at = delay
  return (
    <svg aria-hidden viewBox="500 556 1156 712" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" className={`${lit ? 'sign-lit' : ''} ${className}`}>
      {STROKES.map((d, i) => { const s = at; at += TIME[i] * .8; return <path key={i} d={d} pathLength={1} className={draw ? 'sign-draw' : undefined} style={draw ? { animationDuration: TIME[i] + 's', animationDelay: s.toFixed(2) + 's' } : undefined} /> })}
    </svg>
  )
}
