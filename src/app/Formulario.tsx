'use client'
import React, {useCallback, useEffect, useRef, useState} from "react";
import api from "@/app/api";
import {Col, Row} from "react-bootstrap";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "@/app/firebase";

import {toast, ToastContainer} from "react-toastify";

function formatToMoney(value: number | string, locale = 'en-US', currency = 'USD') {
    const formatter = new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
        useGrouping: true,
    });
    if (isNaN(Number(value)) || value === "") {
        return value
    }
    return formatter.format(Number(value));
}

export interface FormType{
    A: string | number;
    B: string | number;
    C: string | number;
    D?: string | number;
    E?: string | number;
    formatEn?: boolean;
    goldStyle?: object;
    factorStyle?: object;
    entidadStyle?: object;
    factorEditable?: boolean;
    eEditable?: boolean;
}

export interface DataType{
    kitco: number;
    kitco_time?: string;
    kitco_prom: number;
    other: number;
    other_time?: string;
    other_prom: number;
    dolar: number;
    dolar_time?: string;
}

//const bgBlue ={factorStyle:{backgroundColor: "#88a1c8",fontWeight: 'bold'}, goldStyle: {backgroundColor: "#88a1c8",fontWeight: 'bold'}}

const defaultForm: FormType[] = [
    { A: "ONZA", B: 0, C: 0, D: '', E: '', goldStyle: { fontWeight: 'bold' }, entidadStyle: { fontWeight: 'bold' } },
    { A: "USDT", B: 0, C: 0, D: '', E: '', entidadStyle: { color: "red", fontWeight: 'bold' }, goldStyle: { color: "red", fontWeight: 'bold' } },
    { A: "PRECIO REAL", B: 0, C: 0, D: '', E: '', entidadStyle: { fontWeight: 'bold' }, goldStyle: { color: "red", fontWeight: 'bold' } },
    { A: "GOLD", B: 0, C: 0, D: '', E: '', entidadStyle: { fontWeight: 'bold' }, goldStyle: { color: 'red', fontWeight: 'bold' }, factorStyle: { color: "red" } },
    { A: "", B: 0, C: "", D: '', E: '' },
    { A: "", B: 0, C: "", D: '', E: '' },
    { A: "CUENTA", B: 0, C: "1.1%", D: '', E: '', factorEditable: true },
    { A: "EFE", B: 0, C: "1.7%", D: '', E: '', factorEditable: true },
    { A: "USDT", B: "Neto Cuenta", C: "Neto Efe", D: "PESOS", E: "Factor", entidadStyle: { fontWeight: 'bold' }, goldStyle: { fontWeight: 'bold' }, factorStyle: { fontWeight: 'bold' } },
    { A: "", B: 0, C: 0, D: 0, E: "90.5%" },
    { A: "", B: 0, C: 0, D: 0, E: "91.0%" },
    { A: "", B: 0, C: 0, D: 0, E: "91.5%" },
    { A: "", B: 0, C: 0, D: 0, E: "92.0%" },
    { A: "", B: 0, C: 0, D: 0, E: "92.5%" },
    { A: "", B: 0, C: 0, D: 0, E: "93.0%" },
    { A: "", B: 0, C: 0, D: 0, E: "93.5%" },
    { A: "", B: 0, C: 0, D: 0, E: "94.0%" },
    { A: "", B: 0, C: 0, D: 0, E: "94.5%" },
    { A: "", B: 0, C: 0, D: 0, E: "95.0%" },
    { A: "", B: 0, C: 0, D: 0, E: "0.0%", eEditable: true },
]

export default function Formulario() {
    const [isError, setIsError] = useState(false)
    const [errorKitko, setErrorKitko] = useState(false)
    //let defaultwindow = false
    const dateNow = new Date().toLocaleTimeString()
    let DataDefault = {
        kitco: 0,
        kitco_prom: 0,
        kitco_time: dateNow,
        other: 0,
        other_prom: 0,
        other_time: dateNow,
        dolar: 0,
        dolar_time: dateNow
    }
    if (typeof window !== "undefined") {
        //defaultwindow = window.innerWidth <= 468
        if(localStorage.getItem('data')){
            DataDefault = JSON.parse(localStorage.getItem('data') || JSON.stringify(DataDefault))
        }
        if(localStorage.getItem('dataForm')){
            //defaultForm = Object.assign(defaultForm,JSON.parse(localStorage.getItem('dataForm') || JSON.stringify(defaultForm)))
        }
    }
    const [isMobile, setIsMobile] = useState(false);
    const [timeScrenshot, setTimeScrenshot] = useState('')
    const [data, setData] = useState<DataType>(DataDefault)

    const [fix] = useState(31.10347)
    const [dataForm, setDataForm] = useState<FormType[]>(defaultForm);

    // Escuchar cambios de Firebase
    useEffect(() => {
        const docRef = doc(db, "config", "dataForm");
        const unsubscribe = onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) {
                const remoteData = docSnap.data().data as FormType[];
                // Solo actualizamos si hay cambios reales para evitar bucles
                if (JSON.stringify(remoteData) !== JSON.stringify(dataForm)) {
                    setDataForm(remoteData);
                }
            }
        });
        return () => unsubscribe();
    }, []);

    // Guardar cambios en Firebase
    const saveToFirebase = async (newData: FormType[]) => {
        try {
            await setDoc(doc(db, "config", "dataForm"), {
                data: newData,
                updatedAt: new Date()
            });
        } catch (error) {
            console.error("Error saving to Firebase:", error);
        }
    }
    const defaultValue = "4333.00"
    const defaultValueKitco= "3310.08"

    useEffect(() => {
        init().then(() => {});
        const metaViewport = document.createElement('meta');
        metaViewport.name = 'viewport';
        metaViewport.content = 'width=device-width, initial-scale=1.0, user-scalable=no';
        document.head.appendChild(metaViewport);

        setIsMobile(window.innerWidth <= 992);

        return () => {
            document.head.removeChild(metaViewport);
        };
     // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const originalTitle = document.title;

        const handleBlur = () => {
            document.title = "¡Vuelve pronto! - Precios de Oro";
        };

        const handleFocus = () => {
            document.title = originalTitle;
        };

        window.addEventListener('blur', handleBlur);
        window.addEventListener('focus', handleFocus);

        return () => {
            window.removeEventListener('blur', handleBlur);
            window.removeEventListener('focus', handleFocus);
            document.title = originalTitle;
        };
    }, [data.dolar]);

    const abortRef = useRef<AbortController | null>(null)
    const baseInterval = 15000
    const maxInterval = 60000
    const intervalRef = useRef(baseInterval)
    const lastDataRef = useRef<DataType | null>(null)
    const lastSaveRef = useRef(0)

    const saveIfChanged = (key: string, value: unknown, throttleMs = 2000) => {
        if (typeof window === 'undefined') return
        const now = Date.now()
        const prev = localStorage.getItem(key)
        const next = JSON.stringify(value)
        if (prev !== next && now - lastSaveRef.current > throttleMs) {
            localStorage.setItem(key, next)
            lastSaveRef.current = now
        }
    }

    const init = useCallback(async () => {
        const nowData = data

        let res = await api.kitco()
        if(res.mid === 0){
            nowData.kitco_time = new Date().toLocaleTimeString()
            if (typeof window !== "undefined") {
                nowData.kitco = Number(localStorage.getItem('kitco') || defaultValueKitco)
            }
            setErrorKitko(true)
        }else{
            nowData.kitco = res.mid
            nowData.kitco_time = new Date().toLocaleTimeString()
            setErrorKitko(false)
            if (typeof window !== "undefined") {
                localStorage.setItem('kitco',String(res.mid))
            }
        }

        res = await api.other()
        nowData.other = (res.mid)
        nowData.other_time = new Date().toLocaleTimeString()

        res = await api.bancodebogota()
        nowData.dolar_time = new Date().toLocaleTimeString()
        if(res.mid === 0){
            if (typeof window !== "undefined") {
                nowData.dolar = Number(localStorage.getItem('dolar') || defaultValue)
            }
            setIsError(true)
        }else{
            nowData.dolar = res.mid
            setIsError(false)
            if (typeof window !== "undefined") {
                localStorage.setItem('dolar',String(res.mid))
            }
        }

        //Sacar promedios con el fix
        nowData.other_prom = ((nowData.other*(res.mid)*(fix)))
        nowData.kitco_prom = (((errorKitko?(nowData.kitco):nowData.kitco) *(res.mid)*(fix)))
        saveIfChanged('data', nowData)
        calculos(nowData)
    }, []);


    useEffect(() => {
        let handle: number | undefined
        let stopped = false

        const loop = async () => {
            if (document.visibilityState !== 'visible') return
            // cancel previous
            abortRef.current?.abort()
            const ctrl = new AbortController()
            abortRef.current = ctrl
            try {
                const before = JSON.stringify(lastDataRef.current)
                // pass signal to api
                const kitco = await api.kitco(ctrl.signal)
                const other = await api.other(ctrl.signal)
                const banco = await api.bancodebogota(ctrl.signal)

                // Build nowData based on previous state to avoid stale
                const nowData = {
                    ...data,
                    kitco: kitco.mid ? kitco.mid : data.kitco,
                    kitco_time: new Date().toLocaleTimeString(),
                    other: other.mid || data.other,
                    other_time: new Date().toLocaleTimeString(),
                    dolar: banco.mid || data.dolar,
                    dolar_time: new Date().toLocaleTimeString(),
                } as DataType

                // recompute prom based on dolar result present or previous
                const dolarToUse = banco.mid || data.dolar
                const kitcoVal = kitco.mid ? kitco.mid : nowData.kitco + 2
                const kVal = (errorKitko ? kitcoVal : kitcoVal)
                nowData.other_prom = (nowData.other * (dolarToUse) * (fix))
                nowData.kitco_prom = (kVal * (dolarToUse) * (fix))

                const after = JSON.stringify(nowData)
                const changed = before !== after
                if (changed) {
                    lastDataRef.current = nowData
                    saveIfChanged('data', nowData)
                    calculos(nowData)
                    intervalRef.current = baseInterval
                } else {
                    intervalRef.current = Math.min(maxInterval, intervalRef.current * 2)
                }
            } catch (e) {
                // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                // @ts-expect-error
                if (e?.name !== 'AbortError') {
                    // backoff on errors
                    intervalRef.current = Math.min(maxInterval, intervalRef.current * 2)
                }
            } finally {
                if (!stopped && document.visibilityState === 'visible') {
                    handle = window.setTimeout(loop, intervalRef.current)
                }
            }
        }

        const onVisibility = () => {
            if (document.visibilityState === 'visible') {
                if (handle) clearTimeout(handle)
                loop().then()
            } else {
                if (handle) clearTimeout(handle)
                abortRef.current?.abort()
            }
        }

        document.addEventListener('visibilitychange', onVisibility)
        // first run
        loop().then()
        return () => {
            stopped = true
            if (handle) clearTimeout(handle)
            abortRef.current?.abort()
            document.removeEventListener('visibilitychange', onVisibility)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const calculos = (nowData: DataType) => {
        setData({ ...nowData })

        // clone dataForm to avoid in-place mutation
        const newDataForm = dataForm.map((row) => ({ ...row }))

        const fixVal = Number(fix)
        const kitco = nowData.kitco
        const dolar = nowData.dolar

        // 0: ONZA
        newDataForm[0].B = kitco
        newDataForm[0].C = kitco * fixVal

        // 1: USDT
        newDataForm[1].B = dolar
        newDataForm[1].C = 0 // No se usa según Excel

        // 3: GOLD (B3 en Excel) = B1*B2/A5
        const goldB3 = (kitco * dolar) / fixVal
        newDataForm[3].B = goldB3

        // 4: Fix en A5
        newDataForm[4].A = String(fixVal)

        // 2: PRECIO REAL (B3 en Excel)
        newDataForm[2].B = goldB3

        // 6: 1.1% CUENTA
        const factor6 = Number(String(newDataForm[6].C).replace('%', '')) / 100
        newDataForm[6].B = goldB3 - (goldB3 * factor6)
        newDataForm[6].D = goldB3 * factor6

        // 7: 1.7% EFE
        const factor7 = Number(String(newDataForm[7].C).replace('%', '')) / 100
        newDataForm[7].B = goldB3 - (goldB3 * factor7)
        newDataForm[7].D = goldB3 * factor7

        // Tabla de porcentajes a partir del índice 9
        for (let i = 9; i < newDataForm.length; i++) {
            const factorE = Number(String(newDataForm[i].E).replace('%', '')) / 100
            // D: Bruto = B3 * E
            const bruto = goldB3 * factorE
            newDataForm[i].D = bruto
            // B: Neto Cuenta = B7 * E
            newDataForm[i].B = newDataForm[6].B * factorE
            // C: Neto Efe = B8 * E
            newDataForm[i].C = newDataForm[7].B * factorE
            // A: Valor / Dolar = D / B2
            newDataForm[i].A = formatToMoney(bruto / dolar)
        }

        const prev = JSON.stringify(dataForm)
        const next = JSON.stringify(newDataForm)
        if (prev !== next) {
            saveIfChanged('dataForm', newDataForm)
            setDataForm(newDataForm)
            saveToFirebase(newDataForm)
        }
    }

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth <= 992);
        };
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    const captureRef = useRef<HTMLDivElement>(null);

    const handleCapture = async () => {
        if (captureRef.current) {
            try {
                const { default: html2canvas } = await import('html2canvas')
                const canvas = await html2canvas(captureRef.current);
                canvas.toBlob(async (blob) => {
                    if (blob) {
                        if(isMobile){
                            if (navigator.share) {
                                const file = new File([blob], "screenshot.png", { type: "image/png" });
                                try {
                                    toast.success("Imagen lista para ser compartida");
                                    await navigator.share({
                                        files: [file],
                                        title: "Precio",
                                        text: "",
                                    });
                                    // eslint-disable-next-line @typescript-eslint/no-unused-vars
                                } catch (error) {}
                            } else {
                                toast.warning("La API de compartir no está soportada en este dispositivo.");
                                const dataUrl = canvas.toDataURL("image/png");
                                const link = document.createElement("a");
                                link.href = dataUrl;
                                link.download = "screenshot.png";
                                link.click();
                            }
                        }else{
                            try {
                                const item = new ClipboardItem({ "image/png": blob });
                                await navigator.clipboard.write([item]);
                                toast.success("Imagen copiada al portapapeles");
                                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                            } catch (error) {
                                toast.error("Error al copiar la imagen al portapapeles");
                            }
                        }
                    }
                }, "image/png");
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
            } catch (error) {
                toast.error("Error al capturar la pantalla");
            }
        }
        setTimeScrenshot('')

    };

    return (
        <>
            <ToastContainer />
            <main className={'card'}>
                <Row>
                    <Col xs={12} md={5}>
                        <div className={'table-container table-responsive'} key={data.other}>
                            <table>
                                <thead>
                                <tr>
                                    <th>Entidad</th>
                                    <th>Gold / Dolar</th>
                                    <th>Hora</th>
                                    <th></th>
                                </tr>
                                </thead>
                                <tbody>
                                {errorKitko ? (
                                    <tr>
                                        <td>Ingrese Kitco</td>
                                        <td>
                                            <input
                                                type={"number"}
                                                className={'form-control'}
                                                name={'kitco'}
                                                placeholder={"kitco"}
                                                autoComplete={'off'}
                                                value={data.kitco}
                                                onChange={(e) => {
                                                    const nowData = {...data}

                                                    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                                                    // @ts-expect-error
                                                    nowData.kitco = Number(e.target.value) || null;
                                                    setData({...nowData})
                                                    calculos(nowData)
                                                    if (typeof window !== "undefined") {
                                                        localStorage.setItem('kitco', String(e.target.value || null))
                                                    }
                                                }}
                                            />
                                        </td>
                                        <td>{String(data.kitco_time?.split(" ")[0])}</td>
                                        <td>{formatToMoney(data.kitco_prom)}</td>
                                    </tr>
                                    ):(
                                        <tr>
                                            <td className={'justify-content-between'}>Kitco</td>
                                            <td>{formatToMoney(data.kitco)}</td>
                                            <td>{String(data.kitco_time?.split(" ")[0])}</td>
                                            <td>{formatToMoney(data.kitco_prom)}</td>
                                        </tr>
                                )}
                                <tr>
                                    <td>Gold Price</td>
                                    <td>{formatToMoney(data.other)}</td>
                                    <td>{String(data.other_time?.split(" ")[0])}</td>
                                    <td>{formatToMoney(data.other_prom)}</td>
                                </tr>
                                {/*<tr>*/}
                                {/*    <td>Tradingview</td>*/}
                                {/*    <td></td>*/}
                                {/*    <td></td>*/}
                                {/*    <td></td>*/}
                                {/*</tr>*/}
                                {isError ? (
                                    <tr>
                                        <td>Ingrese dolar ⬇</td>
                                        <td>
                                            <input
                                                type={"number"}
                                                className={'form-control'}
                                                name={'bancodebogota'}
                                                placeholder={"4333"}
                                                autoComplete={'off'}
                                                value={data.dolar}
                                                onChange={(e) => {
                                                    const nowData = {...data}
                                                    nowData.dolar = Number(e.target.value || 0)
                                                    setData({...nowData})
                                                    calculos(nowData)
                                                    if (typeof window !== "undefined") {
                                                        localStorage.setItem('dolar', String(e.target.value || defaultValue))
                                                    }
                                                }}
                                            />
                                        </td>
                                        <td>{data.dolar_time?.split(" ")[0]}</td>
                                        <td>{formatToMoney(data.dolar)}</td>
                                    </tr>
                                ) : (
                                    <tr>
                                        <td>Banco de bogota</td>
                                        <td>{formatToMoney(data.dolar)}</td>
                                        <td>{String(data.dolar_time?.split(" ")[0])}</td>
                                        <td>{'Dolar compra'}</td>
                                    </tr>
                                )}
                                </tbody>
                            </table>
                        </div>
                        <iframe id={'myiframe'}
                                style={{overflow: 'hidden', pointerEvents: 'none', width: '100%', border: 'none'}}
                                scrolling="no"
                                rel="preconnect"
                                src="https://pbit.bancodebogota.com/Indicadores/Tirilla.aspx" height={50}></iframe>
                    </Col>
                    <Col xs={12} md={7}>
                        <div ref={captureRef} style={{display: 'flex',flexDirection: 'column'}}>
                            {timeScrenshot !== "" && (
                                <span style={{width:'100%',textAlign:'center'}}>
                                    {timeScrenshot}
                                </span>)
                            }
                            <div className={'table-container table-responsive'} >
                                <table>
                                    <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>A</th>
                                        <th>B</th>
                                        <th>C</th>
                                        <th>D</th>
                                        <th>E</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {dataForm.map((row, index) => (
                                        <tr key={index}>
                                            <td>{index}</td>
                                            <td style={row.entidadStyle}>{row.formatEn ? formatToMoney(row.A) : row.A}</td>
                                            <td style={row.goldStyle}>{typeof row.B === 'number' ? formatToMoney(row.B) : row.B}</td>
                                            <td style={row.factorStyle}>
                                                {row.factorEditable ? (
                                                    <input type="text"
                                                           value={row.C}
                                                           className={'form-control'}
                                                           autoComplete={'off'}
                                                           placeholder={"0.0%"}
                                                           onChange={(e) => {
                                                               const newData = [...dataForm]
                                                               newData[index].C = e.target.value
                                                               setDataForm(newData)
                                                               calculos(data)
                                                           }}
                                                    />
                                                ) : (typeof row.C === 'number' ? formatToMoney(row.C) : row.C)}</td>
                                            <td style={row.goldStyle}>{typeof row.D === 'number' ? formatToMoney(row.D) : row.D}</td>
                                            <td style={row.goldStyle}>
                                                {row.eEditable ? (
                                                    <input type="text"
                                                           value={row.E}
                                                           className={'form-control'}
                                                           autoComplete={'off'}
                                                           placeholder={"0.0%"}
                                                           onChange={(e) => {
                                                               const newData = [...dataForm]
                                                               newData[index].E = e.target.value
                                                               setDataForm(newData)
                                                               calculos(data)
                                                           }}
                                                    />
                                                ) : row.E}</td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <div className={'isMovile'} >
                            <button onClick={
                                () => {
                                    setTimeScrenshot(`${new Date().toLocaleDateString()} - ${new Date().toLocaleTimeString()} `)
                                    setTimeout(() => {
                                        handleCapture().then()
                                    }, 500)
                                }
                            }>
                                {isMobile?"Compartir tabla":"Copiar pantallazo al portapapeles"}
                            </button>
                        </div>
                    </Col>
                </Row>
                <span>v1.1</span>
            </main>
        </>
    );
}
