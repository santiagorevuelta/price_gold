'use client'
import React, {useCallback, useEffect, useRef, useState} from "react";
import api from "@/app/api";
import {Col, OverlayTrigger, Row, Tooltip} from "react-bootstrap";
import { doc, onSnapshot, setDoc, addDoc, collection, query, orderBy, limit, getDocs } from "firebase/firestore";
import { db, auth } from "@/app/firebase";
import { signInAnonymously } from "firebase/auth";
import Presence from "@/app/Presence";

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
    D?: string | number | undefined;
    E?: string | number;
    formatEn?: boolean;
    goldStyle?: React.StyleHTMLAttributes<object>;
    factorStyle?:  React.StyleHTMLAttributes<object>;
    entidadStyle?: React.StyleHTMLAttributes<object>;
    factorEditable?: boolean;
    style?: React.StyleHTMLAttributes<object>;
    eEditable?: boolean;
    formula?: {
        B?: string;
        C?: string;
        D?: string;
        E?: string;
        A?: string;
    };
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

const bgBlue ={ style: {fontWeight: 'bold'}}

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-expect-error
const defaultForm: FormType[] = [
    { A: "ONZA", B: "", C: 0,D:'',E:'',F:'' ,goldStyle: {fontWeight: 'bold'},entidadStyle:{fontWeight: 'bold'}, formula: { C: "B0 / 31.10347" }  },
    {
        A: "USD", B: "", C: 0,D:'',E:'',F:'', entidadStyle: {color: "red",fontWeight: 'bold'},goldStyle: {color: "red",fontWeight: 'bold'}, formula: { B: "Banco de Bogotá" }},
    {A: "Precio Real", B: "", C: 0,D:'',E:'',F:'',entidadStyle:{fontWeight: 'bold'}, goldStyle: {color: "red",fontWeight: 'bold'}, formula: { B: "B0 * B1 / A4" } },
    {
        A: "GOLD",
        B: "",
        C: 0,D:'',E:'',F:'',
        entidadStyle:{fontWeight: 'bold'},
        goldStyle: {backgroundColor: "yellow",color:'red',fontWeight: 'bold'},
        factorStyle: {color: "red"},
        formula: { B: "Aplicación Gold Price" }
    },
    { A: "", B: "", C: "", D: '', E: '' },
    { A: "", B: "", C: "", D: '', E: '' },
    { A: "Cuenta", B: 0, C: "1.1", D: '', E: '', factorEditable: true, formula: { B: "B3 - D6", D: "B3 * C6" } },
    { A: "Efe", B: 0, C: "1.7", D: '', E: '', factorEditable: true, formula: { B: "B3 - D7", D: "B3 * C7" } },
    { A: "USDT", B: "Neto Cuenta", C: "Neto Efe", D: "PESOS", E: "Factor", ...bgBlue  },
    { A: "", B: 0, C: 0, D: 0, E: "90.5%", formula: { D: "B3 * E9", B: "B6 * E9", C: "B7 * E9", A: "D9 / B1" } },
    { A: "", B: 0, C: 0, D: 0, E: "91.0%", formula: { D: "B3 * E10", B: "B6 * E10", C: "B7 * E10", A: "D10 / B1" } },
    { A: "", B: 0, C: 0, D: 0, E: "91.5%", formula: { D: "B3 * E11", B: "B6 * E11", C: "B7 * E11", A: "D11 / B1" } },
    { A: "", B: 0, C: 0, D: 0, E: "92.0%", formula: { D: "B3 * E12", B: "B6 * E12", C: "B7 * E12", A: "D12 / B1" } },
    { A: "", B: 0, C: 0, D: 0, E: "92.5%", formula: { D: "B3 * E13", B: "B6 * E13", C: "B7 * E13", A: "D13 / B1" } },
    { A: "", B: 0, C: 0, D: 0, E: "93.0%", formula: { D: "B3 * E14", B: "B6 * E14", C: "B7 * E14", A: "D14 / B1" } },
    { A: "", B: 0, C: 0, D: 0, E: "93.5%", formula: { D: "B3 * E15", B: "B6 * E15", C: "B7 * E15", A: "D15 / B1" } },
    { A: "", B: 0, C: 0, D: 0, E: "94.0%", formula: { D: "B3 * E16", B: "B6 * E16", C: "B7 * E16", A: "D16 / B1" } },
    { A: "", B: 0, C: 0, D: 0, E: "94.5%", formula: { D: "B3 * E17", B: "B6 * E17", C: "B7 * E17", A: "D17 / B1" } },
    { A: "", B: 0, C: 0, D: 0, E: "95.0%", formula: { D: "B3 * E18", B: "B6 * E18", C: "B7 * E18", A: "D18 / B1" } },
    { A: "", B: 0, C: 0, D: 0, E: "0.0", eEditable: true, formula: { D: "B3 * E19", B: "B6 * E19", C: "B7 * E19", A: "D19 / B1" } },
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
        if(localStorage.getItem('configForm')){
            try {
                const config = JSON.parse(localStorage.getItem('configForm') || "{}");
                if (config.cuenta !== undefined) defaultForm[6].C = config.cuenta;
                if (config.efe !== undefined) defaultForm[7].C = config.efe;
                if (config.extraFactor !== undefined) defaultForm[19].E = config.extraFactor;
            } catch (e) {
                console.error("Error parsing configForm", e);
            }
        }
    }
    const [isMobile, setIsMobile] = useState(false);
    const [timeScrenshot, setTimeScrenshot] = useState('')
    const [data, setData] = useState<DataType>(DataDefault)

    const [fix] = useState(31.10347)
    const [dataForm, setDataForm] = useState<FormType[]>(defaultForm);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const editingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const [logs, setLogs] = useState<[]>([]);
    const [showLogs, setShowLogs] = useState(false);

    // Autenticación anónima "por debajo"
    useEffect(() => {
        signInAnonymously(auth)
            .then(() => {
                setIsAuthenticated(true);
            })
            .catch((error) => {
                if (error.code === 'auth/configuration-not-found') {
                    toast.error("Debes habilitar 'Anonymous Auth' en la consola de Firebase.");
                } else {
                    toast.error("Error al autenticar: " + error.message);
                }
            });
    }, []);

    // Escuchar cambios de Firebase
    useEffect(() => {
        if (!isAuthenticated) return;
        const docRef = doc(db, "config", "dataForm");
        const unsubscribe = onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) {
                const remoteData = docSnap.data();
                // Si la data remota tiene el nuevo formato (solo cuenta, efe y opcionalmente factor extra)
                if (remoteData.config && !isEditing) {
                    const { cuenta, efe } = remoteData.config;
                    const updatedForm = dataForm.map((row, idx) => {
                        const newRow = { ...row };
                        if (idx === 6 && cuenta !== undefined) newRow.C = cuenta;
                        if (idx === 7 && efe !== undefined) newRow.C = efe;
                        //if (idx === 19 && extraFactor !== undefined) newRow.E = extraFactor;
                        return newRow;
                    });

                    if (JSON.stringify(updatedForm) !== JSON.stringify(dataForm)) {
                        setDataForm(updatedForm);
                    }
                } else if (Array.isArray(remoteData.data)) {
                    // Fallback para formato antiguo (array completo)
                    // if (JSON.stringify(remoteData.data) !== JSON.stringify(dataForm)) {
                    //     setDataForm(remoteData.data);
                    // }
                }
            }
        });

        // Cargar logs iniciales
        fetchLogs();

        return () => unsubscribe();
    }, [isAuthenticated, dataForm]);

    const fetchLogs = async () => {
        if (!isAuthenticated) return;
        try {
            const q = query(collection(db, "logs"), orderBy("timestamp", "desc"), limit(10));
            const querySnapshot = await getDocs(q);
            const logsData = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setLogs(logsData);
        } catch (error) {
            console.error("Error al cargar logs:", error);
        }
    }

    // Guardar cambios en Firebase y registrar logs
    const saveToFirebase = useCallback(async (newData: FormType[]) => {
        if (!isAuthenticated) return;
        try {
            const timestamp = new Date();
            const configToSave = {
                cuenta: newData[6].C,
                efe: newData[7].C,
                extraFactor: newData[19]?.E
            };

            // Actualizar documento principal con solo la configuración esencial
            await setDoc(doc(db, "config", "dataForm"), {
                config: configToSave,
                updatedAt: timestamp
            });

            // Guardar LOG del ajuste
            await addDoc(collection(db, "logs"), {
                userId: auth.currentUser?.uid || "anonymous",
                userAgent: navigator.userAgent,
                platform: navigator.platform,
                timestamp: timestamp,
                action: "ajuste_config",
                configSnapshot: configToSave
            });

            // Actualizar lista local de logs
            fetchLogs();

        } catch (error) {
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-expect-error
            if (error.code === 'permission-denied') {
                toast.error("Error de permisos en Firebase. Revisa las reglas de seguridad.");
            } else {
                // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                // @ts-expect-error
                toast.error("Error al sincronizar con Firebase: " + error.message);
            }
        }
    }, [isAuthenticated, isEditing]);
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
        const originalTitle = "GMT - Precios de Oro en Vivo";
        document.title = originalTitle;

        const handleBlur = () => {
            document.title = "¡Vuelve pronto! - GMT Oro";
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
       try {
           const nowData = { ...data };

           // Realizar peticiones en paralelo para mejorar la velocidad de carga
           const [resKitco, resOther, resBancodebogota] = await Promise.all([
               api.kitco(),
               api.other(),
               api.bancodebogota()
           ]);

           // Procesar Kitco
           if(resKitco.mid === 0){
               nowData.kitco_time = new Date().toLocaleTimeString()
               if (typeof window !== "undefined") {
                   nowData.kitco = Number(localStorage.getItem('kitco') || defaultValueKitco)
               }
               setErrorKitko(true)
           }else{
               nowData.kitco = resKitco.mid
               nowData.kitco_time = new Date().toLocaleTimeString()
               setErrorKitko(false)
               if (typeof window !== "undefined") {
                   localStorage.setItem('kitco',String(resKitco.mid))
               }
           }

           // Procesar Other
           nowData.other = resOther.mid
           nowData.other_time = new Date().toLocaleTimeString()

           // Procesar Banco de Bogotá
           nowData.dolar_time = new Date().toLocaleTimeString()
           if(resBancodebogota.mid === 0){
               if (typeof window !== "undefined") {
                   nowData.dolar = Number(localStorage.getItem('dolar') || defaultValue)
               }
               setIsError(true)
           }else{
               nowData.dolar = resBancodebogota.mid
               setIsError(false)
               if (typeof window !== "undefined") {
                   localStorage.setItem('dolar',String(resBancodebogota.mid))
               }
           }

           //Sacar promedios con el fix
           nowData.other_prom = ((nowData.other*(nowData.dolar)*(fix)))
           nowData.kitco_prom = ((nowData.kitco *(nowData.dolar)*(fix)))
           saveIfChanged('data', nowData)
           calculos(nowData)
           fetchLogs();
       }catch (error) {
           console.error("Error in init:", error);
       }
     // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data, fix, errorKitko, defaultValueKitco, defaultValue]);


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
                const kitcoVal = kitco.mid ? kitco.mid : nowData.kitco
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
    const calculos = (nowData: DataType, currentForm?: FormType[]) => {
        setData({ ...nowData })

        // clone dataForm to avoid in-place mutation
        const newDataForm = (currentForm || dataForm).map((row) => ({ ...row }))
        const fixVal = Number(fix)
        const kitco = nowData.kitco
        const dolar = nowData.dolar
        const goldPrice = Number(nowData.other)//Number(String(nowData.other).substring(0, 6))

        //Number(nowData.other)//Number(parseFloat(String(data.other_prom)).toFixed(2));

        // 0: ONZA
        newDataForm[0].B = kitco
        newDataForm[0].C = kitco / fixVal

        // 1: USDT
        newDataForm[1].B = dolar
        newDataForm[1].A = "USD"
        newDataForm[1].C = "" // No se usa según Excel

        // 2: B2 = B0 * B1 / A4
        const goldB2 = Number(kitco * dolar) / Number(fixVal)
        newDataForm[2].B = goldB2
        newDataForm[2].C = ""

        // 3: GOLD (B3 en Excel) = Aplicación de gold price
        const goldB3 = goldPrice
        newDataForm[3].B = goldB3
        newDataForm[3].C = goldB2 - goldB3



        // 4: Fix en A4
        newDataForm[4].A = String(fixVal)

        // 6: 1.1% CUENTA
        if (newDataForm[6].C === "") newDataForm[6].C = "1.1";
        const factor6 = Number(String(newDataForm[6].C).replace('%', '')) / 100
        newDataForm[6].D = goldB2 * factor6
        newDataForm[6].B = goldB2 - newDataForm[6].D

        // 7: 1.7% EFE
        if (newDataForm[7].C === "") newDataForm[7].C = "1.7";
        const factor7 = Number(String(newDataForm[7].C).replace('%', '')) / 100
        newDataForm[7].D = goldB2 * factor7
        newDataForm[7].B = goldB2 - newDataForm[7].D

        // Tabla de porcentajes a partir del índice 9
        for (let i = 9; i < newDataForm.length; i++) {
            const factorE = Number(String(newDataForm[i].E).replace('%', '')) / 100
            // D: Bruto = B3 * E
            const bruto = goldB2 * factorE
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
            // Solo guardamos en localStorage la configuración mínima para evitar desfasar información dinámica
            const configMinimal = {
                cuenta: newDataForm[6].C,
                efe: newDataForm[7].C,
                extraFactor: newDataForm[19]?.E
            };
            saveIfChanged('configForm', configMinimal)
            setDataForm(newDataForm)
            if (!isEditing) {
                saveToFirebase(newDataForm)
            }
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
            <Presence />
            <ToastContainer />
            <main className={'card'}>
                <Row>
                    <Col>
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
                    <Col>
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
                                    {dataForm.map((row, index) => {
                                        const renderCell = (value: string | number | undefined, formula?: string | undefined, style?: object, isEditable?: boolean, col?: "C" | "E") => {
                                            const content = isEditable ? (
                                                <input type="text"
                                                       className={'form-control'}
                                                       autoComplete={'off'}
                                                       placeholder={String(value)}
                                                       //value={String(value)}
                                                       onChange={(e) =>{
                                                           setIsEditing(true);
                                                           if (editingTimeoutRef.current) clearTimeout(editingTimeoutRef.current);
                                                           editingTimeoutRef.current = setTimeout(() => {
                                                               setIsEditing(false);
                                                           }, 5000); // 5 segundos de gracia después de editar

                                                           const newData = [...dataForm]
                                                           if (col === 'C') newData[index].C = e.target.value
                                                           if (col === 'E') newData[index].E = e.target.value
                                                           setDataForm(newData)
                                                           calculos(data, newData)
                                                       }}
                                                       onBlur={(e) => {
                                                           // Al perder el foco, forzamos el fin de la edición para que se guarde
                                                           setIsEditing(false);
                                                           if (editingTimeoutRef.current) clearTimeout(editingTimeoutRef.current);

                                                           const newData = [...dataForm]
                                                           let val = e.target.value;
                                                           if (val === "") {
                                                               if (index === 6) val = "1.1";
                                                               if (index === 7) val = "1.7";
                                                           }
                                                           if (col === 'C') newData[index].C = val
                                                           if (col === 'E') newData[index].E = val
                                                           setDataForm(newData)
                                                           calculos(data, newData)
                                                           saveToFirebase(newData);
                                                       }}
                                                />
                                            ) : (typeof value === 'number' ? formatToMoney(value) : value);

                                            if (formula) {
                                                return (
                                                    <OverlayTrigger
                                                        placement="top"
                                                        overlay={<Tooltip>{formula}</Tooltip>}
                                                    >
                                                        <td style={style}>{content}</td>
                                                    </OverlayTrigger>
                                                );
                                            }
                                            return <td style={style}>{content}</td>;
                                        };

                                        return (
                                            <tr key={index} style={row.style}>
                                                <td>{index}</td>
                                                {renderCell(row.formatEn ? formatToMoney(row.A) : row.A, row.formula?.A, row.entidadStyle)}
                                                {renderCell(row.B, row.formula?.B, row.goldStyle)}
                                                {renderCell(row.C, row.formula?.C, row.factorStyle, row.factorEditable, 'C')}
                                                {renderCell(row.D, row.formula?.D, row.goldStyle)}
                                                {renderCell(row.E ?? '', row.formula?.E, row.goldStyle, row.eEditable, 'E')}
                                            </tr>
                                        );
                                    })}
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
                <div style={{ textAlign: 'center', marginTop: '10px', paddingBottom: '20px' }}>
                    <span style={{ color: '#b8860b', fontWeight: 'bold', cursor: 'pointer' }} onClick={() => setShowLogs(!showLogs)}>
                        GMT v1.1 {showLogs ? "▲" : "▼"}
                    </span>

                    {showLogs && (
                        <div style={{ marginTop: '20px', textAlign: 'left', fontSize: '12px', background: '#f9f9f9', padding: '15px', borderRadius: '8px', border: '1px solid #ddd' }}>
                            <h6 style={{ color: '#b8860b' }}>Historial de Ajustes (Últimos 10)</h6>
                            <div className="table-responsive">
                                <table className="table table-sm">
                                    <thead>
                                        <tr>
                                            <th>Fecha</th>
                                            <th>ID Usuario</th>
                                            <th>Dispositivo</th>
                                            <th>Acción</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {logs.map((log) => (
                                            <tr key={log.id}>
                                                <td>{log.timestamp?.toDate ? log.timestamp.toDate().toLocaleString() : 'N/A'}</td>
                                                <td><small>{log.userId?.substring(0, 10)}...</small></td>
                                                <td><small>{log.platform} / {log.userAgent?.split(') ')[0]?.split(' (')[1] || 'N/A'}</small></td>
                                                <td>{log.action}</td>
                                            </tr>
                                        ))}
                                        {logs.length === 0 && (
                                            <tr>
                                                <td colSpan={4} className="text-center">No hay logs registrados aún.</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </>
    );
}
