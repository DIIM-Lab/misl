/* Local, orthographic STL viewer. Camera movement never changes the print pose. */
(() => {
  "use strict";
  const { sin, cos, min, max, round } = Math;

  // Binary STL may itself have a "solid" header. Inspect the fixed-length records first.
  function readSTL(buffer) {
    const data = new DataView(buffer);
    const count = data.byteLength >= 84 ? data.getUint32(80, true) : 0;
    let xyz;
    if (count && data.byteLength === 84 + 50 * count) {
      xyz = new Float64Array(9 * count);
      for (let i = 0; i < count; i++) {
        for (let j = 0; j < 9; j++) xyz[9*i+j] = data.getFloat32(96+50*i+4*j, true);
      }
    } else {
      const source = new TextDecoder().decode(buffer);
      if (!/^\s*solid\b/i.test(source)) throw Error("Expected a binary or ASCII STL file.");
      const points = [];
      for (const row of source.matchAll(/^[ \t]*vertex[ \t]+(\S+)[ \t]+(\S+)[ \t]+(\S+)/gim)) {
        points.push(Number(row[1]), Number(row[2]), Number(row[3]));
      }
      xyz = new Float64Array(points);
    }
    if (!xyz.length || xyz.length % 9 || !xyz.every(Number.isFinite)) {
      throw Error("The STL has incomplete triangles or invalid coordinates.");
    }
    return xyz;
  }

  function orient(src, pose) {
    if (!["as_is", "base", "side", "tilt"].includes(pose)) throw Error("Unknown print pose.");
    const p = src.slice();
    const low = [Infinity,Infinity,Infinity], high = [-Infinity,-Infinity,-Infinity];
    for (let i=0; i<p.length; i+=3) {
      const x=src[i], y=src[i+1], z=src[i+2];
      if (pose==="side") {
        p[i+1]=-z; p[i+2]=y;
      } else if (pose==="tilt") {
        p[i]=(x+z)/Math.SQRT2; p[i+2]=(z-x)/Math.SQRT2;
      }
      for (let j=0; j<3; j++) {
        low[j]=min(low[j],p[i+j]); high[j]=max(high[j],p[i+j]);
      }
    }
    const size=high.map((hi,j)=>hi-low[j]);
    if (size.some(v=>!(v>0) || !Number.isFinite(v))) throw Error("Expected a solid part with three positive dimensions.");
    // Shift to the centre. The build plane is now at -size[2]/2.
    for (let i=0; i<p.length; i++) p[i]-=low[i%3]+size[i%3]/2;
    return {p, size};
  }

  // X and Y are screen coordinates. Positive depth points toward the eye.
  function project(p, view, yaw, pitch, w, h, zoom) {
    const c=cos(yaw), s=sin(yaw), u=sin(pitch), v=cos(pitch);
    let x0=Infinity, y0=Infinity, x1=-Infinity, y1=-Infinity;
    for (let i=0; i<p.length; i+=3) {
      const radial=s*p[i]-c*p[i+1];
      const x=c*p[i]+s*p[i+1], y=u*radial-v*p[i+2];
      view[i]=x; view[i+1]=y; view[i+2]=v*radial+u*p[i+2];
      x0=min(x0,x); x1=max(x1,x); y0=min(y0,y); y1=max(y1,y);
    }
    const scale=zoom*min(.82*w/(x1-x0),.78*h/(y1-y0));
    const cx=(w-scale*(x1+x0))/2, cy=(h-scale*(y1+y0))/2;
    for (let i=0; i<p.length; i+=3) {
      view[i]=cx+scale*view[i]; view[i+1]=cy+scale*view[i+1]; view[i+2]*=scale;
    }
    return {c,s,u,v,scale,cx,cy};
  }

  function bed(ctx, size, camera, w, h, pixelRatio) {
    const {c,s,u,v,scale,cx,cy}=camera;
    if (u<=.06) return;
    const base=cy+scale*v*size[2]/2;
    ctx.save();
    const mx=w/2-cx, my=h*.58-base;
    const fade=ctx.createRadialGradient(mx,my,0,mx,my,Math.hypot(w,h)*.55);
    fade.addColorStop(0,"rgba(109,148,153,.45)");
    fade.addColorStop(.55,"rgba(109,148,153,.25)");
    fade.addColorStop(1,"rgba(109,148,153,0)");
    ctx.strokeStyle=fade;
    ctx.lineWidth=pixelRatio*.85;
    ctx.globalAlpha=min(1,(u-.06)*4);
    ctx.translate(cx,base);
    const desired=32*pixelRatio/scale, mag=10**Math.floor(Math.log10(desired));
    const step=scale*mag*[1,2,5,10].find(m=>mag*m>=desired*.76);
    const span= Math.hypot(w,h/u)+Math.abs(base)+Math.abs(cx);
    ctx.beginPath();
    for (let d=-span+span%step; d<=span; d+=step) {
      ctx.moveTo(c*d-s*span,u*(s*d+c*span)); ctx.lineTo(c*d+s*span,u*(s*d-c*span));
      ctx.moveTo(s*d-c*span,u*(-c*d-s*span)); ctx.lineTo(s*d+c*span,u*(-c*d+s*span));
    }
    ctx.stroke();
    // A soft contact shadow aligned with the build plane.
    ctx.transform(c,u*s,s,-u*c,0,0);
    ctx.scale(scale*size[0]*.78,scale*size[1]*.78);
    const shadow=ctx.createRadialGradient(0,0,0,0,0,1);
    shadow.addColorStop(0,"rgba(9,58,61,.44)");
    shadow.addColorStop(.56,"rgba(9,58,61,.21)");
    shadow.addColorStop(.78,"rgba(9,58,61,.045)");
    shadow.addColorStop(1,"rgba(9,58,61,0)");
    ctx.fillStyle=shadow; ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }

  // Orthographic software rasterization works offline, including without WebGL.
  function raster(p, image, depth) {
    const {width:w,height:h,data:rgba}=image;
    depth.fill(-Infinity); rgba.fill(0);
    for (let i=0; i<p.length; i+=9) {
      const x=p[i], y=p[i+1], z=p[i+2];
      const ax=p[i+3]-x, ay=p[i+4]-y, az=p[i+5]-z;
      const bx=p[i+6]-x, by=p[i+7]-y, bz=p[i+8]-z;
      const nz=ay*bx-ax*by;
      if (nz<=1e-9) continue;
      const nx=az*by-ay*bz, ny=ax*bz-az*bx, n=Math.hypot(nx,ny,nz);
      const sun=max(0,(-.70*nx-.55*ny+.45*nz)/n);
      const gloss=max(0,(-.36*nx-.40*ny+.84*nz)/n)**22;
      const light=.10+.16*nz/n-.12*ny/n+.67*sun;
      const r=7+63*light+66*gloss, g=76+134*light+50*gloss, b=82+103*light+49*gloss;
      const x0=max(0,Math.ceil(min(x,p[i+3],p[i+6]))), x1=min(w-1,Math.floor(max(x,p[i+3],p[i+6])));
      const y0=max(0,Math.ceil(min(y,p[i+4],p[i+7]))), y1=min(h-1,Math.floor(max(y,p[i+4],p[i+7])));
      for (let sy=y0; sy<=y1; sy++) {
        for (let sx=x0; sx<=x1; sx++) {
          const a=(bx*(sy-y)-by*(sx-x))/nz, bWeight=(ay*(sx-x)-ax*(sy-y))/nz;
          if (a< -1e-7 || bWeight< -1e-7 || a+bWeight>1.0000001) continue;
          const k=sy*w+sx, d=z+az*a+bz*bWeight;
          if (d<=depth[k]) continue;
          depth[k]=d;
          const o=4*k;
          rgba[o]=r; rgba[o+1]=g; rgba[o+2]=b; rgba[o+3]=255;
        }
      }
    }
  }

  // Screen-space ambient shade in recesses, with a fine contrasting silhouette.
  function shade(image, depth) {
    const {width:w,height:h,data:rgba}=image;
    const reach=max(3,round(min(w,h)*.023));
    const probes=[-1,1,-w,w];
    for (let y=1; y<h-1; y++) {
      for (let x=1; x<w-1; x++) {
        const k=y*w+x, z=depth[k];
        if (z===-Infinity) continue;
        let factor=1.02-.1*x/w-.08*y/h;
        if (x>=reach && x<w-reach && y>=reach && y<h-reach) {
          for (const offset of probes) {
            // Discount the slope of the surface itself.
            const slope=depth[k+offset]-z;
            if (Math.abs(slope)>3) continue;
            for (let r=reach; r>=1; r=r>>1) {
              const delta=(depth[k+offset*r]-z)/r-slope;
              if (delta>.1 && delta<12) factor-=.05*min(1,delta);
            }
          }
        }
        const curvature=4*z-depth[k-w]-depth[k+w]-depth[k-1]-depth[k+1];
        if (curvature>4) factor*=.70;
        else if (curvature>1) factor*=1.11;
        else if (curvature<-1) factor*=.75;
        const o=4*k;
        rgba[o]*=factor; rgba[o+1]*=factor; rgba[o+2]*=factor;
      }
    }
  }

  class PartView {
    constructor(canvas) {
      this.canvas=canvas;
      this.ctx=canvas.getContext("2d");
      this.buffer=document.createElement("canvas");
      this.layer=this.buffer.getContext("2d");
      canvas.style.touchAction="none";
      if (!canvas.hasAttribute("tabindex")) canvas.tabIndex=0;
      if (!canvas.hasAttribute("aria-label")) {
        canvas.setAttribute("aria-label","3D part preview. Drag or use arrow keys to rotate. Use plus and minus to zoom, Home to reset.");
      }
      this.resize=new ResizeObserver(()=>this.requestDraw());
      this.resize.observe(canvas);
      canvas.addEventListener("pointerdown",e=>{
        if (!this.points || e.button!==0 || !e.isPrimary) return;
        canvas.setPointerCapture(e.pointerId);
        this.drag=e; canvas.style.cursor="grabbing";
      });
      canvas.addEventListener("pointermove",e=>{
        if (!this.drag || this.drag.pointerId!==e.pointerId) return;
        this.rotate((this.drag.clientX-e.clientX)*.011,(e.clientY-this.drag.clientY)*.011);
        this.drag=e;
      });
      canvas.addEventListener("lostpointercapture",()=>{
        this.drag=null; canvas.style.cursor=this.points?"grab":"default";
      });
      canvas.addEventListener("dblclick",()=>this.reset());
      canvas.addEventListener("wheel",e=>{
        if (!this.points || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?160:1);
        this.zoom(Math.exp(-max(-160,min(160,delta))*.0018));
      },{passive:false});
      canvas.addEventListener("keydown",e=>{
        if (!this.points || e.ctrlKey || e.altKey || e.metaKey) return;
        switch(e.key) {
          case "ArrowLeft": this.rotate(.17,0); break;
          case "ArrowRight": this.rotate(-.17,0); break;
          case "ArrowUp": this.rotate(0,-.14); break;
          case "ArrowDown": this.rotate(0,.14); break;
          case "+": case "=": this.zoom(1.2); break;
          case "-": this.zoom(1/1.2); break;
          case "0": case "Home": this.reset(); break;
          default: return;
        }
        e.preventDefault();
      });
      this.clear();
    }
    load(buffer, pose="as_is") {
      this.clear();
      this.source=readSTL(buffer);
      return this.orient(pose);
    }
    orient(pose="as_is") {
      if (!this.source) return null;
      const {p,size}=orient(this.source,pose);
      this.points=p; this.size=size; this.pose=pose;
      this.view=new Float64Array(p.length);
      this.canvas.style.cursor="grab";
      this.reset();
      return size.slice();
    }
    rotate(dx,dy) {
      this.yaw+=dx;
      this.pitch=min(Math.PI/2,max(-Math.PI/2,this.pitch+dy));
      this.requestDraw();
    }
    zoom(factor) {
      if (factor>0 && Number.isFinite(factor)) {
        this.magnification=min(4,max(.35,this.magnification*factor));
        this.requestDraw();
      }
    }
    reset() {
      this.yaw=.55; this.pitch=.64; this.magnification=1;
      this.requestDraw();
    }
    clear() {
      this.source=this.points=this.view=this.size=this.pose=this.drag=null;
      this.canvas.style.cursor="default";
      this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
    }
    requestDraw() {
      if (this.pending || !this.points) return;
      this.pending=requestAnimationFrame(()=>{this.pending=0; this.draw();});
    }
    draw() {
      const canvas=this.canvas, ctx=this.ctx;
      const w=canvas.clientWidth, h=canvas.clientHeight;
      if (!w || !h || !this.points) return;
      // Supersample the silhouette, limiting memory on very large or HiDPI screens.
      const ratio=min(max(1,window.devicePixelRatio||1),3,Math.sqrt(2400000/(w*h)));
      const aa=min(max(2,ratio),Math.sqrt(2400000/(w*h)));
      const width=max(1,round(w*aa)), height=max(1,round(h*aa));
      if (canvas.width!==round(w*ratio)) canvas.width=round(w*ratio);
      if (canvas.height!==round(h*ratio)) canvas.height=round(h*ratio);
      if (!this.image || this.image.width!==width || this.image.height!==height) {
        this.buffer.width=width; this.buffer.height=height;
        this.image=this.layer.createImageData(width,height);
        this.depth=new Float32Array(width*height);
      }
      const camera=project(this.points,this.view,this.yaw,this.pitch,width,height,this.magnification);
      raster(this.view,this.image,this.depth);
      shade(this.image,this.depth);
      this.layer.putImageData(this.image,0,0);
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.save();
      ctx.scale(canvas.width/width,canvas.height/height);
      bed(ctx,this.size,camera,width,height,aa);
      ctx.drawImage(this.buffer,0,0);
      ctx.restore();
    }
  }
  window.PartView=PartView;
})();
