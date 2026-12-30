import agentStyles from './agent-picker.css';
import boardStyles from './board.css';
import styles from './styles.css';
import panel from './panel.html';
export function createPanelMarkup(version) { return '<style>'+styles+boardStyles+agentStyles+'</style>'+panel.replaceAll('${SCRIPT_VERSION}',version); }
