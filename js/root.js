'use strict';
if(location.pathname==='/index.html'&&location.protocol==='https:'){
 history.replaceState(history.state,'','/'+location.search+location.hash);
}
