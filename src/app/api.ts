const api = {
    bancodebogota: async (signal?: AbortSignal) => {
        const result = {mid:0}
       try {
           const response = await fetch('/api/getUsd', { signal });
           const data = await response.json();
           if(data.usd){
               result.mid = Number(data.usd[0].split(':')[1].trim().replaceAll(',','.'))
           }else{
               result.mid = 0
           }
           return result
           // eslint-disable-next-line @typescript-eslint/no-unused-vars
       }catch (e) {
            return result
       }
    },
    kitco: async (signal?: AbortSignal) => {
        const res = {mid:0};
        try {
            const response = await fetch('/api/getKitco', { signal });
            if (!response.ok) return res;
            const result = await response.json();
            res.mid = result.mid ?? 0;
            return res;
        }catch(e) {
            console.error(e)
            return res;
        }
    },
    other: async (signal?: AbortSignal)=>{
        const res = {mid:0};
        try {
            const response = await fetch('/api/getGold', { signal });
            if (!response.ok) return res;
            const result = await response.json();
            //
            //kilo *32.1507466
            //gramo /31.1034768
            res.mid = Number((result.items[0]['xauPrice'] / 31.1034768).toFixed(2))
            return res
        }catch(e) {
            console.error(e)
            return res;
        }
    }
}


export default api
