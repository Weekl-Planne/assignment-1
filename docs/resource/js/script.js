const dd = console.log;
const ls = localStorage;

const radian = v => Math.PI / 180 * v;

const App = {
    init() {

        Panorama.init();
        if(location.pathname.includes("info")) Chart.init();

        if(location.pathname == "/") $("header").addClass("main-header");
        if(location.pathname.includes("sub")) Gardens.init();
        if(location.pathname.includes("detail")) Calendar.init();
    }
}

const Panorama = {
    drag : false,
    pos : [0, 0],

    init() {
        Panorama.hook();
    },

    hook() {
        $(document)
            .on("click", '.gallery .item_list .item .btn', Panorama.open)
            .on("mousemove mouseup mousedown mouseleave", ".panorama_box", (e) => {Panorama.mouse[e.type](e);})
            .on("click", ".panorama_box .close", () => {
                if(!$(".panorama_box").hasClass("inv")) {
                    $(".panorama_box").addClass("inv");
                    Panorama.pos = [0,0];
                }
            })
    },

    mouse : {
        mouseup(e) {Panorama.drag = false;},

        mouseleave(e) {Panorama.drag = false;},

        mousedown(e) {Panorama.drag = [e.offsetX, e.offsetY];},

        mousemove(e) {
            if(Panorama.drag) {
                const [x, y] = Panorama.drag;
    
                Panorama.pos[0] -= (e.offsetX - x) * .1;
                Panorama.pos[1] += (e.offsetY - y) * .1;
    
                if (Panorama.pos[1] >= 90) Panorama.pos[1] = 90;
                if (Panorama.pos[1] <= -90) Panorama.pos[1] = -90;
                
                $(".panorama .cube").css({transform: `rotateX(${Panorama.pos[1]}deg) rotateY(${Panorama.pos[0]}deg)`})
    
                Panorama.drag = [e.offsetX, e.offsetY];
            }
        },
    },

    open(e) {
        const name = $(e.currentTarget).data("name");

        $(".panorama .cube .box").css(`background-image`, `url(../resource/정원/${name}.png)`);
        $(".panorama .cube").css({transform: `rotateX(0deg) rotateY(0deg)`})
        $(".panorama_box").removeClass("inv");
    },
}

const Chart = {
    data : [],
    tabs : [],
    labels : [0,1,2,3,4,5,6,7,8],

    ctx : false,

    async init() {
        Chart.data = await $.get(`./api/chart.json?d=${new Date().getTime()}`);
        Chart.ctx = $("#chart")[0].getContext("2d");
        Chart.hook();
        Chart.setTabs();
        Chart.draw();
    },

    // 이벤트
    hook() {
        $(document)
            .on("click", ".chart .content .type_list > .item, .chart .content .cate_list > .item", Chart.chkTap)
            .on("click", ".chart .down", Chart.down)
    },

    // 이미지 다운로드
    down() {
        const download = $(`<a href="${$("#chart")[0].toDataURL()}" download="chart.png"></a>`)[0];
        download.click();
        download.remove();
    },

    // 탭 토글
    chkTap(e) {
        const has = $(e.currentTarget).hasClass("chk") ? "removeClass" : "addClass";
        const type = $($(e.currentTarget)[0].parentElement).hasClass("type_list");
        const val = $(e.currentTarget).data("val");

        if(has == "removeClass") {
            if(Chart.tabs[0].length <= 3 && !type) return alert("항목은 최소 3개를 선택해야합니다.");
            const idx = Chart.tabs[!type ? 0 : 1].findIndex(v => v == val);
            Chart.tabs[!type ? 0 : 1].splice(idx, 1);
        } else {
            if(Chart.tabs[1].length >= 3 && type) return alert("정원은 최대 3개까지 선택가능합니다.");
            Chart.tabs[!type ? 0 : 1].push(val);
        }

        $(e.currentTarget)[has]('chk');

        if(!type) Chart.labels = $(".chart .cate_list .chk").toArray().map(v => $(v).data("idx"));

        Chart.draw();
    },

    // 탭 박스
    setTabs() {
        const labels = [...new Set(Chart.data.labels)];
        const gardens = [...new Set(Chart.data.data.map(v => v.garden))];
        Chart.tabs = [labels, [...gardens].slice(0, 3)];

        $(".chart .content .cate_list").html(labels.map((v, i) => `<div class="item chk jcc" data-idx="${i}" data-type='0' data-val="${v}">${v}</div>`))

        $(".chart .content .type_list").html(gardens.map((v, i) => {
            return `
                <div class="item flex ${i < 3 ? "chk" : ""} aic jcs gap-1" data-val='${v}' data-type='1'>
                    <div class="line" style="background : ${Chart.data.data[i].color};"></div>
                    <span>${v}</span>
                </div>
            `
        }))
    },

    // 차트 정보 그리기
    draw() {
        const ctx = Chart.ctx;
        const angle = 360 / Chart.tabs[0].length;
        const garden = Chart.data.data.filter(v => Chart.tabs[1].includes(v.garden));

        Chart.background();

        garden.forEach(v => {
            const data = v.data.filter((va, i) => Chart.labels.includes(i));

            ctx.strokeStyle = v.color;
            ctx.fillStyle = v.backgroundColor;

            ctx.beginPath();
                data.forEach((va, i) => {
                    const percent = va * 2;

                    const x = Math.cos(radian(angle * i)) * percent + 500;
                    const y = Math.sin(radian(angle * i)) * percent + 350;

                    ctx[i ? "lineTo" : "moveTo"](x, y);
                });

                const x = Math.cos(radian(0)) * (data[0] * 2) + 500;
                const y = Math.sin(radian(0)) * (data[0] * 2) + 350;

            ctx.closePath();
            ctx.lineTo(x, y);
            ctx.fill();
            ctx.stroke();
        });
    },

    // 차트 선 그리기
    background() {
        const ctx = Chart.ctx;
        const angle = 360 / Chart.tabs[0].length;

        ctx.clearRect(0,0,1000,700);
        ctx.fillStyle = "#fff"
        ctx.fillRect(0,0,1000,700);

        ctx.strokeStyle = "#e4e4e4";
        ctx.fillStyle = "black";

        for(let r = 1; r <= 5; r++) {
            ctx.beginPath();
                for(let i = 0; i <= Chart.tabs[0].length; i++) {
                    const x = Math.cos(radian(angle * i)) * (50 * r) + 500;
                    const y = Math.sin(radian(angle * i)) * (50 * r) + 350;

                    ctx[i ? "lineTo" : "moveTo"](x, y);

                    if(i == 0) ctx.fillText(r, x + 5, y - 5);
                }
            ctx.closePath();
            ctx.stroke();

            if(r == 5) {
                for(let i = 0; i <= Chart.tabs[0].length; i++) {
                    const x = Math.cos(radian(angle * i)) * (50 * r) + 500;
                    const y = Math.sin(radian(angle * i)) * (50 * r) + 350;

                    if(Chart.tabs[0][i - 1]) {
                        const x = Math.cos(radian(angle * i)) * (60 * r) + 500;
                        const y = Math.sin(radian(angle * i)) * (60 * r) + 350;

                        ctx.font = "16px sans"
                        ctx.textBaseline = "center";
                        ctx.textAlign = "center";

                        ctx.fillText(Chart.tabs[0][i - 1], x, y);
                    }
                    
                    ctx.moveTo(x, y);
                    ctx.lineTo(500, 350);
                    ctx.stroke();
                }
            }
        }

        ctx.font = "12px sans"
        ctx.fillText(0, 518, 347);
    }

}

const Gardens = {
    data : [],

    async init() {
        Gardens.data = await $.get("/getGardens");
        Gardens.data = Gardens.data.sort((a, b) => a.name.localeCompare(b.name));
        Gardens.setItem(Gardens.data);
        Gardens.hook();
    },
    
    hook() {
        $(document)
            .on("click", ".garden_list #search ~ .btn", Gardens.search)
    },

    search() {
        const val = $(".garden_list #search").val();
        let data = Gardens.data.filter(v => v.name.includes(val.trim()));
        data = data.sort((a, b) => a.name.localeCompare(b.name));
        Gardens.setItem(data);
    },

    setItem(data) {
        $(".garden_list .item_list").html(data.map(v => {
            return `
                <a href='/detail/${v.id}' class="item col-flex aic por">
                    <div class="img">
                        <img src="/resource/image/gardens/${v.image}" alt="#" title="#">
                    </div>
                    
                    <div class="text_box poa">
                        <div class="tag_box flex aic jcs gap-1 por">
                            <div class="tag">${v.name}</div>
                            <div class="tag">${v.connect}</div>
                            <div class="tag">${v.location.split(" ")[1]}</div>
                        </div>
                    </div>
                </a>
            `
        }))
    }
}

const Calendar = {
    plann : [],
    day : [ "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",],

    async init() {
        Calendar.plann = await $.get(`/getPlann/$${new Date().getTime()}`);
        Calendar.setDate();
    },

    setDate() {
        const date = new Date();
        const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
        const first = new Date(date.getFullYear(), date.getMonth(), 1);

        let html = "";
        for(let i = 0; i < first.getDay(); i++) {html += `<small class=""></small>`}
        for(let i = 1; i <= last.getDate(); i++) {html += `<small>${i}</small>`;}
        
        let text = [];
        for(let i = 0; i <= 6; i++) {
            const now = new Date(date.getFullYear(), date.getMonth() + 1, new Date().getDate() + (3 - i)).getDate() == date.getDate();
            if(!(new Date().getDate() + (3 - i) > last.getDate()) && !(new Date().getDate() + (3 - i) < 1)) {
                text.push(`
                    <div class="col-flex aic jcc date ${now ? "now" : ""}">
                        <div>${new Date().getDate() + (3 - i)}</div>
                        <small>${Calendar.day[i]}</small>
                    </div>
                `)
            } else text.push(`<div class="col-flex aic jcc date"></div>`)
        }

        $(".calendar .small_calendar .bottom").html(html);
        $(".calendar .year").html(`${date.getFullYear()}년 ${date.getMonth() + 1}월`);
        $(".calendar .month").html(`${date.getMonth() + 1}월`);
        $(".calendar .today").html(`${date.getDate().toString().padStart(2, 0)}일`);
        $(".calendar .date_box > .col-flex:nth-child(1) .grid").html(text.reverse())
    }
}

$(() => App.init());