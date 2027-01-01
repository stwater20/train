// Reach secondary Live controls via the same disclosures used on the map.
'use strict';
async function expand(page,id) {
  const section = page.locator('details#'+id);
  if (!await section.evaluate(n=>n.open)) await section.locator(':scope > summary').click();
}
async function playTool(page,selector) {
  await page.locator('#toolsBtn').click();
  await expand(page,'playTools');
  await page.locator('#playTools '+selector).click();
  await page.locator('#toolsPanel').waitFor({state:'hidden'});
}
async function followMore(page) {
  await page.locator('#follow').waitFor();
  if (await page.locator('#fDetails[aria-expanded=false]').isVisible()) await page.locator('#fDetails').click();
  await expand(page,'followMore');
}
async function randomTrain(page) {
  if (await page.locator('#side.folded').count() || !await page.locator('#overviewMore > summary').isVisible())
    await page.locator('.tabs [data-tab=info]').click();
  await expand(page,'overviewMore');
  await page.locator('#overviewMore #randomF').click();
}
// Exercise player callbacks and iframe layout without streaming media.
function mockVideoPlayer() {
  window.YT = { Player:class {
    constructor(node,options) {
      this.events = options.events;
      this.stamp = performance.now();
      this.frame = document.createElement('iframe');
      this.frame.src = 'about:blank#'+options.videoId;
      node.replaceWith(this.frame);
      window.mockVideo = this;
      setTimeout(()=>this.events.onReady({target:this}),0);
    }
    getCurrentTime(){return (performance.now()-this.stamp)*this.getPlaybackRate()/1000;}
    getPlaybackRate(){return 1.25;}
    isMuted(){return this.muted;}
    getVolume(){return 50;}
    playVideo(){this.events.onStateChange({target:this,data:1});}
    pauseVideo(){this.events.onStateChange({target:this,data:2});}
    destroy(){this.pauseVideo();this.frame.remove();}
  }};
}
module.exports={expand,playTool,followMore,randomTrain,mockVideoPlayer};
