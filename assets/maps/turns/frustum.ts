import type Phaser from 'phaser';

type Scene = Phaser.Scene;
type Camera = Phaser.Cameras.Scene2D.Camera;
type Object2D = Phaser.GameObjects.GameObject;
type Image = Phaser.GameObjects.Image;

// 城鎮地面以左上角為原點。直立手機上每張可能有四百多萬像素，
// Canvas 只取鏡頭內的原圖，兩邊另留八像素做雙線性取樣。繪完立即還原。
type Draw = (r: Phaser.Renderer.Canvas.CanvasRenderer, img: Image, cam: Camera,
  parent?: Phaser.GameObjects.Components.TransformMatrix) => void;
export function frameFloor(img: Image) {
  const floor = img as Image & {renderCanvas?: Draw};
  const draw = floor.renderCanvas;
  if (!draw || !('currentContext' in img.scene.sys.renderer)) return img;
  floor.renderCanvas = function(r, source, cam, parent) {
    const v = cam.worldView;
    if (parent || cam !== source.scene.cameras.main || cam.disableCull || cam.roundPixels ||
        cam.shakeEffect.isRunning || ('rotation' in cam && cam.rotation) || cam.originX !== .5 || cam.originY !== .5 ||
        source.scrollFactorX !== 1 || source.scrollFactorY !== 1 ||
        !v.width || !v.height || source.isCropped || source.flipX || source.flipY ||
        source.rotation || source.originX || source.originY || source.scaleX <= 0 || source.scaleY <= 0)
      return draw.call(this,r,source,cam,parent);
    const x = Math.max(0, Math.floor((v.x-source.x)/source.scaleX)-8);
    const y = Math.max(0, Math.floor((v.y-source.y)/source.scaleY)-8);
    const endX = Math.min(source.width, Math.ceil((v.x+v.width-source.x)/source.scaleX)+8);
    const endY = Math.min(source.height, Math.ceil((v.y+v.height-source.y)/source.scaleY)+8);
    if (x>=endX || y>=endY) return;
    source.setCrop(x,y,endX-x,endY-y);
    try { draw.call(this,r,source,cam,parent); } finally { source.setCrop(); }
  };
  return img;
}

/**
 * 等 Phaser 完成跟隨與拉近，才用這一幀的視野篩選。不要動原物件的 visible，
 * 影子、碰撞、帶路、地名與動物仍用同一批物件，鏡頭回頭也不用等下一次補磚。
 * 篩選只裝在野外和戶外城鎮的相機管理器，離場還原。保留原有的圖層排序和相機遮罩。
 */
export function clipScenery(scene:Scene) {
  const cameras=scene.cameras;
  const previous=cameras.getVisibleChildren;
  function select(this:typeof cameras,children:Object2D[],camera:Camera){
    const list=previous.call(this,children,camera);
    const v=camera.worldView;
    if(camera!==cameras.main || camera.disableCull || ('rotation' in camera && camera.rotation) || camera.shakeEffect.isRunning ||
        !v.width || !v.height || camera.originX!==.5 || camera.originY!==.5)return list;
    const left=v.x-8,right=v.x+v.width+8,top=v.y-8,bottom=v.y+v.height+8;
    let kept=0;
    for(const child of list){
      if(child.type==='Image' && !child.parentContainer){
        const image=child as Image;
        // 北側長卷的水平位置由視差決定，垂直方向仍與城鎮同速。
        if(image.scrollFactorY===1 && image.originY===0 && image.scaleY>0 && !image.rotation &&
           !image.flipY && !image.isCropped && !image.mask && !image.filters &&
           (image.y>bottom || image.y+image.displayHeight<top))continue;
        if(image.scrollFactorX===1 && image.scrollFactorY===1 && image.scaleX>0 && image.scaleY>0 &&
            image.originX>=0 && image.originX<=1 && image.originY>=0 && image.originY<=1 &&
            !image.isCropped && !image.mask && !image.filters){
          const w=image.displayWidth,h=image.displayHeight;
          // 左右翻面或斜橋的支點不一定在正中央。以支點兩側較長者算上界，
          // 小角度風擺另留弧長，大角度放寬到兩軸長度之和。
          const dx=w*Math.max(image.originX,1-image.originX),dy=h*Math.max(image.originY,1-image.originY);
          const motion=Math.min(1,Math.abs(image.rotation));
          const x=dx+motion*dy,y=dy+motion*dx;
          if(image.x+x<left || image.x-x>right || image.y+y<top || image.y-y>bottom)continue;
        }
      }
      list[kept++]=child;
    }
    list.length=kept;
    return list;
  }
  cameras.getVisibleChildren=select;
  scene.events.once('shutdown',()=>{
    if(cameras.getVisibleChildren===select)cameras.getVisibleChildren=previous;
  });
}
