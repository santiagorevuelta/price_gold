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
        const res = {mid: 0};
        try {
            const response = await fetch('/api/getKitco', { signal });
            const data = await response.json();
            if (data.bid) res.mid = data.bid;
            return res;
        } catch (e) {
            console.error(e);
            return res;
        }
    },
    other: async (signal?: AbortSignal) => {
        const res = {mid: 0};
        try {
            const response = await fetch('/api/getGold', { signal });
            if (!response.ok) return res;
            const result = await response.json();
            // xauCop is already COP/gram from gold-data-api
            if (result.xauCop) res.mid = Number(result.xauCop.toFixed(2));
            return res;
        } catch(e) {
            console.error(e);
            return res;
        }
    }
}


export default api
