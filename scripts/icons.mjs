import fs from 'node:fs';
const names =
  'car-front gauge wrench history messages-square layout-grid settings chevron-right chevron-down plus x trash-2 pencil check calendar-days list-checks images fuel chart-no-axes-column shopping-cart circle-help circle-check circle-alert circle-dashed clock-3 boxes layers rotate-3d rotate-ccw maximize minimize scan cog sliders-horizontal printer download paint-bucket clipboard-list search arrow-up-right camera calendar-plus octagon-alert arrow-left door-open play pause mouse-pointer-click save file-text archive-restore triangle-alert minus droplet disc-3 snowflake battery wind fan zap car thermometer git-pull-request box stethoscope house store euro'.split(
    ' '
  );
const paths = Object.fromEntries(
  names.map((name) => [
    name,
    fs
      .readFileSync('node_modules/lucide-static/icons/' + name + '.svg', 'utf8')
      .split(/<svg[^>]*>/)[1]
      .split('</svg>')[0]
      .trim(),
  ])
);
fs.writeFileSync(
  'js/icons.js',
  `// Lucide icons, license in vendor/LUCIDE-LICENSE.txt
const paths = ${JSON.stringify(paths, null, 2)};
export function icon(name, size = 20) {
  return '<svg class="icon" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
}
`
);
