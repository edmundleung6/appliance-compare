const SITE="https://edmundleung6.github.io/appliance-compare/";
chrome.runtime.onInstalled.addListener(()=>chrome.contextMenus.create({id:"find",title:"用「電器比一比」查詢「%s」",contexts:["selection"]}));
chrome.contextMenus.onClicked.addListener((i)=>{if(i.menuItemId=="find"&&i.selectionText)chrome.tabs.create({url:SITE+"?q="+encodeURIComponent(i.selectionText.trim().slice(0,60))})});
