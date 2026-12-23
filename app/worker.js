/* CPU-heavy research runs away from chart gestures. */
importScripts('rule.js','engine.js','signals.js');
self.onmessage=function(event){try{const {series,settings,type,until}=event.data;if(type==='signals'){self.postMessage({ok:true,result:PartisanSignals.report(series.map(s=>({code:s.code,bars:PartisanEngine.indicators(s.bars)})),settings)});return;}self.postMessage({ok:true,result:PartisanEngine.backtest(series,settings,until)});}catch(error){self.postMessage({ok:false,error:error.message});}};
