import { Droplet, Zap, Trees } from 'lucide-react'

function Tree({ x, y, size = 1, shade = '#148477' }: {x:number; y:number; size?:number; shade?:string}) {
  return <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M0 0V-70" stroke="#164b47" strokeWidth="5" />
    <path d="M0-22C-43-19-23-98 0-99S41-19 0-22" fill={shade} />
    <path d="M0-99Q32-51 0-22C39-17 20-99 0-99" fill="#103c38" opacity=".22" />
    <path d="M0-10V-78M0-38L-13-52M0-56L9-68" fill="none" stroke="#164b47" strokeWidth="2.5" strokeLinecap="round" />
  </g>
}

function Block({ x, y, w, color, rows = 4 }: {x:number; y:number; w:number; color:string; rows?:number}) {
  return <g transform={`translate(${x} ${y})`}>
    <path fill={color} d={`M0 0h${w}v${rows*23+12}H0z`} />
    <rect width={w*.23} height={rows*23+12} x={w*.77} fill="#0a4b52" opacity=".23" />
    <path stroke="#28665f" strokeWidth="4" d={`M-2 0H${w+2}`} />
    {Array.from({length:rows},(_,i)=><g key={i} transform={`translate(0 ${10+i*23})`}>
      <path stroke="#215762" strokeWidth="12" strokeDasharray="9 7" d={`M8 5H${w*.74}`} />
      <path stroke="#215762" strokeWidth="12" d={`M${w*.84} 5h7`} />
      <path stroke="#fff9d8" strokeWidth="3" d={`M1 13H${w*.77}`} />
    </g>)}
  </g>
}

export function CityScene() {
  return <svg className="city-art" viewBox="0 0 690 518" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stopColor="#bde9e7"/><stop offset="1" stopColor="#fff5cd"/></linearGradient>
      <linearGradient id="sun" x2="0" y2="1"><stop stopColor="#ff9863"/><stop offset="1" stopColor="#ffd979"/></linearGradient>
      <clipPath id="edge"><path d="M48 406Q72 145 280 62Q532-35 644 246Q714 434 587 469Q267 523 48 406"/></clipPath>
      <pattern id="glass" width="14" height="18" patternUnits="userSpaceOnUse"><rect x="3" y="2" width="7" height="13" fill="#427f85" opacity=".46"/></pattern>
      <pattern id="arches" width="84" height="98" patternUnits="userSpaceOnUse"><path fill="#367675" d="M0 0H84V98H76V48a34 34 0 0 0-68 0V98H0Z"/><path d="M6 94V48a36 36 0 0 1 72 0V94" stroke="#195252" strokeWidth="7"/></pattern>
    </defs>
    <g clipPath="url(#edge)">
      <rect width="690" height="518" fill="url(#sky)"/>
      <circle cx="457" cy="162" r="78" fill="url(#sun)"/>
      <g className="sky-drift" fill="#fffefa">
        <path d="M103 172q6-16 38-15a26 26 0 0 1 47-11a38 38 0 0 1 71 10q28-3 45 16z"/>
        <path d="M421 197q13-12 49-10a22 22 0 0 1 36-8q33-45 65 3 39-4 51 15z"/>
        <path d="M265 93q7-8 23-7 15-26 31-3 21-1 28 10z"/>
      </g>
      <path fill="#94c8bb" d="M0 344L165 228l71 41 87-44 96 72 150-67 121 45v177H0z"/>
      {Array.from({length:18},(_,i)=>{
        const h=90+(i*37)%103
        return <g key={i} transform={`translate(${35+i*36} ${403-h})`}>
          <rect width="43" height={h} fill={i%2?'#99cdc6':'#74b1b3'}/><rect width="35" height={h} fill="url(#glass)"/>
        </g>
      })}
      <Block x={187} y={245} w={78} color="#e88a61" rows={7}/>
      <Block x={109} y={304} w={99} color="#ffca78" rows={5}/>
      <Block x={476} y={262} w={95} color="#f6b656" rows={7}/>
      <Block x={546} y={300} w={70} color="#e98258" rows={5}/>
      <path d="M277 364V247H455V364" fill="#fff2c5"/>
      <path d="M264 252l27-29h144l28 29" fill="#29706c"/>
      <path d="M261 252H467" stroke="#15494e" strokeWidth="7"/>
      {[285,315,345,375,405,435].map(x=><path key={x} d={`M${x} 319v-41a9 9 0 1 1 18 0v41z`} fill="#25555a"/>)}
      <g transform="translate(361 0)">
        <path d="M-39 316V183H39V316" fill="#f6bc63"/>
        <path d="M22 183H39V316H22" fill="#d57d4e"/>
        <path d="M-31 181v-26a31 31 0 0 1 62 0v26" fill="#1c827a"/>
        <path d="M0 124Q-18 136-17 174M0 124Q19 134 18 174M0 127V96" stroke="#154b50" strokeWidth="3"/>
        <path fill="#f47350" d="M2 96q12-8 29 1v13q-16-7-29-1"/>
        <path d="M-43 181H43M-43 253H43" stroke="#164d4e" strokeWidth="7"/>
        <path d="M-37 175H37M-39 246H39" stroke="#ffedbd" strokeWidth="6"/>
        <circle cy="215" r="23" fill="#fff7d8" stroke="#19555b" strokeWidth="5"/>
        <path d="M0 198v17l12 5" stroke="#144750" strokeWidth="3.5" strokeLinecap="round"/>
        <path fill="#135457" d="M-16 316v-36a16 16 0 0 1 32 0v36"/>
      </g>
      <g fill="#237e71">{[54,104,191,276,453,517,585,644].map((x,i)=><circle key={x} cx={x} cy={387} r={48+i%3*12}/>)}</g>
      <rect y="398" width="700" height="110" fill="#52b7af"/>
      <path stroke="#c9eee1" strokeWidth="4" strokeDasharray="35 15 10 40" d="M138 436h496M163 453h392M227 468h275"/>
      <g transform="translate(0 34)">
        <rect y="294" width="690" height="98" fill="url(#arches)"/>
        <path stroke="#143e49" strokeWidth="10" d="M0 305H690"/>
        <path stroke="#fcefbb" strokeWidth="4" d="M0 299H690"/>
        <g className="metro">
          {[0,1,2].map(i=><g key={i} transform={`translate(${137+i*137} 0)`}>
            <path fill="#fff9e5" stroke="#18535b" strokeWidth="2" d="M0 294v-27q0-9 10-9h105q15 1 21 28v8z"/>
            <path d="M5 289H133" stroke="#f47d4a" strokeWidth="6"/>
            <path stroke="#195162" strokeWidth="16" strokeDasharray="19 5" d="M8 273H126"/>
            <path stroke="#93baba" strokeWidth="2" d="M32 261v33m67-33v33"/>
          </g>)}
        </g>
      </g>
    </g>
    <g className="foreground">
      <path d="M8 401Q95 393 149 430Q180 454 284 461Q164 485 38 426Z" fill="#2e9680"/>
      <Tree x={114} y={424} size={1.26} shade="#0f625b"/><Tree x={68} y={413} size={.9} shade="#59ad7f"/>
      <Tree x={165} y={443} size={.72} shade="#91bd66"/>
      <path d="M399 473Q493 463 534 427T690 398Q649 484 399 473" fill="#126a62"/>
      <Tree x={601} y={440} size={1.42} shade="#278d71"/><Tree x={647} y={416} shade="#074f50"/><Tree x={550} y={445} size={.85} shade="#73b973"/>
      <path d="M38 417q32-27 65 4 9-25 36 2 27-15 43 24-95-3-144-30M498 460q14-36 53-15 26-38 49-10 30-29 58-9-44 35-160 34" fill="#124a49"/>
      <path d="M285 438h83l-17 14h-51Z" fill="#134d53"/><path d="M320 435v-61l-37 61Z" fill="#fff6d3"/><path d="M324 435v-57l35 57Z" fill="#ff8455"/>
    </g>
    <g className="birds" stroke="#164851" strokeWidth="3" strokeLinecap="round">
      <path d="M242 120q9-3 16 6 5-11 16-11M283 143q7-1 11 5 4-8 12-8M486 81q9-3 16 6 5-11 16-11"/>
    </g>
    {[[167,207,'#1975ab',Droplet],[543,140,'#e16529',Zap],[626,273,'#157865',Trees]].map(([x,y,c,Icon],i)=>{
      const SymbolIcon = Icon as typeof Zap
      return <g key={i} transform={`translate(${x} ${y})`}>
        <g className={`city-pin pin-${i}`}>
          <path d="M-24 0a24 24 0 1 1 48 0q0 15-24 38Q-24 15-24 0" fill="white"/>
          <circle r="19" fill={String(c)} />
          <SymbolIcon x={-11} y={-11} width={22} height={22} stroke="white" strokeWidth={2.2}/>
        </g>
      </g>
    })}
  </svg>
}
