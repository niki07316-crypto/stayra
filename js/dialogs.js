// Keep Tab inside the topmost native modal, including a photo opened over another dialog.
document.addEventListener('keydown',event=>{
 if(event.key!=='Tab'||event.altKey||event.metaKey||event.ctrlKey||event.defaultPrevented)return;
 const dialog=event.target.closest?.('dialog[open]');
 if(!dialog||!dialog.matches(':modal'))return;
 const nodes=[...dialog.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex],[contenteditable=true]')]
  .filter(node=>node.tabIndex>=0&&!node.matches(':disabled')&&!node.closest('[inert]')&&node.getClientRects().length&&getComputedStyle(node).visibility==='visible');
 if(!nodes.length){event.preventDefault();return}
 const first=nodes[0],last=nodes[nodes.length-1];
 if(event.shiftKey?event.target===first:event.target===last){
  event.preventDefault();(event.shiftKey?last:first).focus()
 }
});
