export function DescargaPoster({ oculto }: { oculto: boolean }) {
    return (
        <svg
            className="descarga__poster"
            data-oculto={oculto || undefined}
            viewBox="0 0 1200 600"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
            focusable="false"
        >
            <rect className="poster-cielo" width="1200" height="360" />
            <rect className="poster-campo" y="360" width="1200" height="240" />
            <rect className="poster-surco" y="372" width="1200" height="22" />
            <rect className="poster-surco" y="512" width="1200" height="26" />
            <rect className="poster-surco poster-surco--alt" y="548" width="1200" height="22" />
            <rect className="poster-ruta" y="420" width="1200" height="78" />
            <rect className="poster-banquina" y="420" width="1200" height="4" />
            <rect className="poster-banquina" y="494" width="1200" height="4" />
            {[40, 160, 280, 400, 520, 640, 760, 880, 1000, 1120].map((x) => (
                <rect key={x} className="poster-linea" x={x} y="457" width="56" height="4" />
            ))}

            <rect className="poster-silo poster-silo--b" x="520" y="196" width="104" height="226" />
            <polygon className="poster-techo" points="514,196 572,150 630,196" />
            <rect className="poster-silo" x="640" y="130" width="148" height="292" />
            <polygon className="poster-techo" points="632,130 714,76 796,130" />
            <rect className="poster-faja" x="640" y="214" width="148" height="34" />
            <rect className="poster-silo poster-silo--b" x="804" y="210" width="96" height="212" />
            <polygon className="poster-techo" points="798,210 852,170 906,210" />
            <line className="poster-cinta" x1="930" y1="420" x2="760" y2="96" />

            <rect className="poster-nave" x="900" y="318" width="236" height="104" />
            <rect className="poster-nave-techo" x="890" y="304" width="256" height="16" />
            <rect className="poster-nave-boca" x="944" y="352" width="148" height="70" />

            <rect className="poster-balanza" x="150" y="476" width="264" height="10" />
            <rect className="poster-calador" x="246" y="300" width="10" height="134" />
            <rect className="poster-calador" x="246" y="300" width="74" height="10" />
            <rect className="poster-sonda" x="312" y="310" width="6" height="58" />

            <rect className="poster-caja" x="170" y="392" width="170" height="66" />
            <rect className="poster-carga" x="176" y="380" width="158" height="14" />
            <rect className="poster-cabina" x="342" y="404" width="58" height="66" />
            <rect className="poster-vidrio" x="372" y="414" width="22" height="22" />
            <rect className="poster-chasis" x="166" y="458" width="236" height="12" />
            {[204, 240, 372].map((x) => (
                <circle key={x} className="poster-rueda" cx={x} cy="474" r="14" />
            ))}

            <rect className="poster-poste" x="452" y="330" width="12" height="150" />
            <rect className="poster-cartel" x="430" y="318" width="120" height="22" />
            <rect className="poster-barrera" x="464" y="404" width="96" height="10" />
        </svg>
    );
}
