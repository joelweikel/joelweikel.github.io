(() => {
    const field = document.querySelector('.field');
    const canvas = field.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const motion = document.querySelector('#motion');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const preview = field.classList.contains('preview');
    let w, h, frame, last = 0, time = 0, visible = false, paused = reduced.matches || preview;
    let x = .78, y = .45, tx = x, ty = y, hover = false, influence = 0;
    // A family of cross sections through a moving, illustrative energy surface.
    function draw() {
        ctx.clearRect(0, 0, w, h);
        const small = w < 761 && !preview;
        const count = Math.min(155, Math.ceil(w / 6));
        const cols = Math.ceil(w / 6);
        const shade = ctx.createLinearGradient(0, 0, w, 0);
        shade.addColorStop(0, '#150709aa');
        shade.addColorStop(.36, '#17060877');
        shade.addColorStop(.76, '#1e070800');
        ctx.strokeStyle = '#ffb69d14';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let a = w * .5; a < w; a += 70) { ctx.moveTo(a, 0); ctx.lineTo(a, h); }
        for (let a = h * .5 % 70; a < h; a += 70) { ctx.moveTo(w * .5, a); ctx.lineTo(w, a); }
        ctx.stroke();
        const peak = .77 + .047 * Math.sin(time * .63) + (x - .78) * .2;
        const height = small ? .36 : .69;
        const base = small ? .94 : .8;
        const points = [];
        for (let j = 0; j <= count; j++) {
            const v = j / count;
            const line = new Path2D();
            const ridge = peak + .19 * Math.sin(5 * v - .65 + .28 * Math.cos(time));
            const amp = height * (.78 + .27 * Math.cos(5.7 * v - 1.65)) * (1 + (.45 - y) * .48);
            const row = [];
            for (let i = 0; i <= cols; i++) {
                const u = i / cols;
                const a = u - ridge;
                const wave = Math.sin(9 * u - 6 * v + time * .7);
                const lift = amp * Math.exp(-a*a*24);
                const z = base + .25*v - lift + .08*wave + .055*Math.cos(14*u+6*v+time*.5)
                    - .23*Math.exp(-((u-.46-v*.18)**2)*42)*Math.sin(v*5+time*.4);
                const d = (u-x)**2 + (z-y)**2;
                const py = (z - influence*.12*Math.exp(-d*19))*h;
                const px = u*w;
                line.lineTo(px, py);
                row.push(py);
            }
            points.push(row);
            const light = Math.pow(.5+.5*Math.cos(13*v-time*.58-2),3);
            ctx.strokeStyle = 'rgba(255,'+Math.round(29+light*100)+','+Math.round(10+light*82)+','+(.36+.53*light)+')';
            ctx.lineWidth = .78 + .58*light;
            ctx.stroke(line);
        }
        ctx.lineWidth = .65;
        ctx.strokeStyle = '#ff5c424a';
        ctx.beginPath();
        for (let i = 0; i <= cols; i += 2) {
            const px = w*i/cols;
            ctx.moveTo(px,points[0][i]);
            for (const row of points) ctx.lineTo(px,row[i]);
        }
        ctx.stroke();
        ctx.fillStyle = '#ffd2b9';
        for (let j = 0; j <= count; j += 3) {
            for (let i = 0; i <= cols; i += 2) {
                const px = w*i/cols, py = points[j][i];
                const near = Math.exp(-40*((px/w-x)**2+(py/h-y)**2));
                const size = .8 + 2*near + (i*j%47===7 ? 1.6 : 0);
                ctx.globalAlpha = .32 + near*.66;
                ctx.fillRect(px,py,size,size);
            }
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = shade;
        ctx.fillRect(0,0,w,h);
    }
    function tick(now) {
        frame = 0;
        if (!visible || document.hidden) return;
        if (now-last<32) { schedule(); return; }
        const dt = Math.min(50,now-last);
        if (!paused) time += dt/1000;
        last = now;
        // Fade the local distortion as well as moving its center back to rest.
        const target = hover ? 1 : 0;
        const ease = reduced.matches ? 1 : 1-Math.exp(-dt/(hover ? 100 : 190));
        x += (tx-x)*ease;
        y += (ty-y)*ease;
        influence += (target-influence)*ease;
        const settling = Math.max(Math.abs(tx-x), Math.abs(ty-y), Math.abs(target-influence)) > .001;
        if (!settling) { x=tx; y=ty; influence=target; }
        draw();
        if (!paused || (preview && settling)) schedule();
    }
    function schedule() { if (!frame && visible && w && h) frame=requestAnimationFrame(tick); }
    new ResizeObserver(() => {
        w=field.clientWidth; h=field.clientHeight;
        const scale=Math.min(devicePixelRatio,1.6);
        canvas.width=w*scale; canvas.height=h*scale;
        ctx.setTransform(scale,0,0,scale,0,0);
        schedule();
    }).observe(field);
    new IntersectionObserver(([entry]) => { visible=entry.isIntersecting; schedule(); }).observe(field);
    document.addEventListener('visibilitychange',schedule);
    field.addEventListener('pointermove', e => {
        if (reduced.matches || (paused && !preview)) return;
        const box=field.getBoundingClientRect();
        tx=(e.clientX-box.left)/w; ty=(e.clientY-box.top)/h;
        hover=true; schedule();
    });
    function reset() { hover=false; tx=.78; ty=.45; schedule(); }
    field.addEventListener('pointerleave',reset);
    field.addEventListener('pointercancel',reset);
    field.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') reset(); });
    if (motion) {
        function update() {
            motion.hidden=false;
            motion.textContent=paused ? 'Play motion' : 'Pause motion';
            motion.classList.toggle('play',paused);
            schedule();
        }
        motion.onclick=()=>{ paused=!paused; update(); };
        reduced.onchange=()=>{ paused=reduced.matches; reset(); update(); };
        update();
    }
    if (preview) return;

    const stages=document.querySelectorAll('.pipeline button');
    function showStage(btn) {
        stages.forEach(b=>b.setAttribute('aria-pressed',b===btn));
        document.querySelector('.diagram strong').textContent=btn.dataset.title;
        document.querySelector('.diagram figcaption span').textContent=btn.dataset.note;
    }
    stages.forEach(btn=>btn.onclick=()=>showStage(btn));
    showStage(stages[0]);

    // Synthetic screening results from the pretraining run. Each tuple is
    // [global optimizer step, mean absolute Gibbs error, exact phase accuracy (%)].
    const lessons = [[[500, 88.15, 100.0], [1000, 64.37, 100.0]],
        [[1500, 334.11, 99.58], [2000, 285.71, 99.59], [2500, 147.29, 99.87]],
        [[3000, 215.82, 99.45], [3500, 229.45, 99.37], [4000, 198.13, 99.59], [4500, 170.87, 99.59], [5000, 130.93, 99.69], [5500, 146.34, 99.77], [7000, 68.63, 99.79], [8500, 57.6, 99.85], [10000, 111.42, 99.77], [11500, 52.19, 99.92]],
        [[12000, 336.6, 96.3], [12500, 212.02, 97.38], [13000, 143.26, 98.51], [13500, 207.09, 97.95], [14000, 122.54, 99.0], [14500, 96.44, 98.95], [16000, 98.18, 99.06], [17500, 96.67, 98.91], [19000, 145.81, 98.23], [20500, 43.43, 99.52], [22000, 46.73, 99.62], [23500, 53.39, 99.46], [25000, 51.83, 99.7]],
        [[25500, 305.02, 96.42], [26000, 145.42, 97.33], [26500, 145.8, 97.46], [27000, 127.9, 97.64], [27500, 137.87, 97.74], [28000, 92.23, 98.36], [29500, 112.49, 98.59], [31000, 87.9, 98.28], [32500, 76.17, 98.84], [34000, 99.63, 98.17], [35500, 44.27, 99.14]],
        [[36000, 464.05, 92.94], [36500, 291.46, 95.32], [37000, 209.7, 96.91], [37500, 195.43, 96.5], [38000, 146.3, 97.71], [38500, 166.85, 97.27], [40000, 146.54, 97.55], [41500, 149.0, 97.55], [43000, 137.43, 97.4], [44500, 117.61, 98.37], [46000, 104.77, 98.31], [47500, 102.06, 98.55], [49000, 73.36, 99.0]],
        [[49500, 272.77, 94.54], [50000, 167.07, 96.42], [50500, 294.69, 95.97], [51000, 183.06, 96.75], [51500, 160.08, 96.42], [52000, 142.1, 97.19], [53500, 149.2, 97.83], [55000, 109.76, 97.79], [56500, 96.08, 97.82], [58000, 112.92, 97.35], [59500, 75.78, 98.33], [61000, 62.5, 98.54], [62500, 87.87, 97.89], [64000, 63.72, 98.29]],
        [[64500, 577.11, 84.28], [65000, 486.43, 86.71], [65500, 474.5, 88.82], [66000, 353.12, 89.81], [66500, 310.43, 91.21], [67000, 250.98, 92.71], [68500, 200.89, 93.88], [70000, 172.1, 94.85], [71500, 180.69, 95.29], [73000, 125.66, 96.29], [74500, 135.68, 95.6], [76000, 118.37, 96.55], [77500, 136.62, 96.61], [79000, 115.74, 96.57], [80500, 97.88, 97.05], [82000, 102.74, 96.71], [84000, 102.61, 96.76], [88000, 76.66, 97.33], [92000, 88.14, 97.12], [96000, 77.77, 97.54], [100000, 79.61, 97.59], [104000, 66.37, 97.63], [108000, 63.37, 97.79], [112000, 63.04, 97.95], [116000, 58.6, 98.21], [120000, 58.81, 98.1], [124000, 61.42, 98.26]]];
    const progress = document.getElementById('progress');
    const lesson = progress.querySelector('select');
    const area = progress.querySelector('.trace-area');
    const scrub = progress.querySelector('input');
    const modes = progress.querySelectorAll('button');
    const format = n => n.toLocaleString('en-US');
    let measure = 1;
    const data = lessons.flatMap((rows,stage)=>rows.map(row=>[...row,stage]));
    const totalSteps = data.at(-1)[0];
    const position = step => 100*step/totalSteps;
    let selected = data.length-1;
    scrub.max = selected;

    function inspect(index) {
        selected = index;
        const [step,error,accuracy,stage] = data[index];
        lesson.selectedIndex = stage;
        scrub.value = index;
        const label = 'Step '+format(step)+' · '+(measure===1 ? error.toFixed(2)+' J/mol mean absolute error' : accuracy.toFixed(2)+'% exact phase accuracy');
        scrub.setAttribute('aria-valuetext','Stage '+(stage+1)+' · '+label);
        progress.querySelector('output').textContent = label;
        const cursor = area.querySelector('.cursor');
        cursor.style.left = position(step)+'%';
        cursor.style.top = vertical(data[index][measure])+'%';
    }

    const vertical = value => measure===1 ? 100*(600-value)/600 : 100*(100-value)/20;
    function drawProgress() {
        const energy = measure===1;
        const bottom = energy ? 0 : 80;
        const top = energy ? 600 : 100;
        const readings = area.querySelector('.readings');
        readings.replaceChildren();
        function mark(label,x,y,kind) {
            const tag=document.createElement('span');
            tag.className=kind;
            tag.textContent=label;
            tag.style.left=x+'%';
            tag.style.top=y+'%';
            readings.append(tag);
        }
        for(let i=0;i<=4;i++) {
            mark((top-(top-bottom)*i/4)+(energy?'':'%'),0,i*25,'scale');
        }
        // The last successful check in each stage marks the start of the next.
        lessons.slice(0,-1).forEach(rows=>mark('',position(rows.at(-1)[0]),0,'boundary'));
        const path = data.map(row=>{
            const x = position(row[0]);
            const y = vertical(row[measure]);
            return (x*10)+','+(y*2.4);
        }).join(' L');
        mark('0',0,100,'start');
        for (const step of [30000,60000,90000]) mark(format(step),position(step),100,'middle');
        mark(format(totalSteps),100,100,'end');
        area.querySelector('.curve').setAttribute('d','M'+path);
        area.querySelector('.area').setAttribute('d','M'+path+' L1000,240 L'+position(data[0][0])*10+',240 Z');
        inspect(selected);
        modes.forEach((btn,i)=>btn.setAttribute('aria-pressed',measure===i+1));
    }
    lesson.onchange=()=>inspect(data.findLastIndex(row=>row[3]===lesson.selectedIndex));
    modes.forEach((btn,i)=>btn.onclick=()=>{measure=i+1;drawProgress();});
    scrub.oninput=()=>inspect(Number(scrub.value));
    function nearest(e) {
        const box=area.getBoundingClientRect();
        const step=(e.clientX-box.left)/box.width*totalSteps;
        inspect(data.reduce((best,row,i)=>Math.abs(row[0]-step)<Math.abs(data[best][0]-step)?i:best,0));
    }
    scrub.onpointermove=nearest;
    scrub.onpointerup=nearest;
    drawProgress();

    // Pooled external ORCHID metrics, in percent. Last two entries are F1 bounds.
    const current=['Cinnabar 11',58.23,63.39,53.85,55.14,61.24];
    const metrics=['F1','Precision','Recall'];
    const descriptions=['Harmonic mean of precision and recall','Share of predicted partial melts confirmed by the reference','Share of reference partial melts identified'];
    function chart(id, rows, labels=metrics, notes=descriptions) {
        const plot=document.getElementById(id);
        const bars=plot.querySelector('.bars');
        const caption=plot.querySelector('figcaption');
        let metric=1, selected=rows.findIndex(row=>row[0]===current[0]);
        function describe(i) {
            const row=rows[i];
            const interval=row[4] ? ' (95% interval '+row[4]+'–'+row[5]+'%)' : '';
            caption.textContent=row[0]+' · '+labels[metric-1]+' '+row[metric].toFixed(2)+'%'+
                (metric===1 ? interval : '')+' — '+notes[metric-1]+'.';
        }
        for(let i=0;i<=100;i+=25) {
            const tick=document.createElement('span');
            tick.className='tick'; tick.style.bottom=i+'%'; tick.textContent=i;
            tick.ariaHidden='true'; bars.append(tick);
        }
        const buttons=rows.map(([name],i)=>{
            const btn=document.createElement('button');
            btn.className=name===current[0]?'main':name==='Always positive'?'rule':'';
            btn.innerHTML='<span class="fill"><b></b></span><span class="ci"></span><span class="label"></span>';
            btn.querySelector('.label').textContent=id==='history'?name.replace('Cinnabar ','V'):name;
            btn.onpointerenter=btn.onfocus=()=>describe(i);
            btn.onpointerleave=btn.onblur=()=>describe(selected);
            btn.onclick=()=>{selected=i;refresh();};
            bars.append(btn);
            return btn;
        });
        const controls=labels.map((label,i)=>{
            const btn=document.createElement('button');
            btn.textContent=label; btn.onclick=()=>{metric=i+1;refresh();};
            plot.querySelector('.options').append(btn);
            return btn;
        });
        function refresh() {
            controls.forEach((btn,i)=>btn.setAttribute('aria-pressed',i+1===metric));
            buttons.forEach((btn,i)=>{
                const row=rows[i], value=row[metric].toFixed(2);
                btn.setAttribute('aria-label',row[0]+', '+labels[metric-1]+' '+value+'%');
                btn.setAttribute('aria-pressed',i===selected);
                btn.querySelector('b').textContent=value;
                btn.querySelector('.fill').style.setProperty('--score',value+'%');
                const ci=btn.querySelector('.ci');
                ci.hidden=metric!==1||!row[4];
                if (!ci.hidden) { ci.style.bottom=row[4]+'%'; ci.style.height=(row[5]-row[4])+'%'; }
            });
            describe(selected);
        }
        refresh();
    }
    chart('comparison',[current,['Roost',44.74,55.88,37.30,41.18,48.12],['XGBoost',38.43,51.06,30.81,34.96,41.93],['CrabNet',31.17,49.46,22.75,27.58,34.63],['Always positive',53.21,36.25,100,51.64,54.67]]);
    // Development grid, 1,001 local solver points per phase. Exact and multiphase accuracy.
    chart('history',[
        ['Cinnabar 2',68.67,49.90],['Cinnabar 3',74.06,59.14],
        ['Cinnabar 4',78.35,62.27],['Cinnabar 5',81.69,64.71],
        ['Cinnabar 11',84.13,68.93]
    ],['All points','Multiphase only'],[
        'Exact phase matches across 37 validation systems',
        'Exact matches where two or more phases coexist, averaged over 36 systems'
    ]);
})();
