import colors from "colors"
import cron from "node-cron"
import { blockNumberDA } from "../blockchain/data-access";

interface blockEventObject {
  id: string;
  provider: any;
  contract: any;
  event: any;
  times: number;
  handler: (event: any, id: string) => Promise<void>;
  blockNumController: any;
}

export const handleEvent = async (props: blockEventObject) => {
  const { id, provider, contract, event, times, handler, blockNumController } = props;
  console.log("handleEvent");
  let latestBlockNumber: number;


  const handletransactions = async () => {
    if (!latestBlockNumber) return;


    try {
      let latestBlock = Number(latestBlockNumber)
      let blockNumber = await provider.getBlockNumber();


      if (blockNumber > latestBlock) {
        blockNumber = (blockNumber > latestBlock + 1000) ? (latestBlock + 1000) : blockNumber;

        let txHistory = contract.queryFilter(
          event,
          latestBlock + 1,
          blockNumber
        );

        await txHistory.then(async (res: any) => {
          for (let index in res) {
            await handler(res[index], id);
          }
        });

        latestBlockNumber = blockNumber;
        await blockNumberDA.update({
          filter: { id: id },
          data: { latestBlock: blockNumber }
        }
        );

      }
    } catch (err) {
      if (err instanceof Error && err.message === "missing response") {
        console.log(colors.red("you seem offline"));
      } else {
        console.log("handleEvent err", err);
      }
    }
  };

  const handleEvent = async () => {
    let blockNumber: number;

    try {
      const result = await blockNumberDA.findOne({
        filter: { id: id }
      });
      
      if (!result) throw new Error("not find");
      blockNumber = result.latestBlock;

    } catch (err) {
      blockNumber = await provider.getBlockNumber();
      await blockNumberDA.create({
        id: id,
        latestBlock: blockNumber,
      });
      console.log("handleEvent err", err);
    }

    latestBlockNumber = blockNumber;
    cron.schedule(`*/${times} * * * * *`, () => {
      // console.log(`running a transaction handle every ${times} second`);
      handletransactions();
    });

  };

  handleEvent();
};
