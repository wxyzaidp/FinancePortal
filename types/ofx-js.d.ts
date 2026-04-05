declare module 'ofx-js' {
  export default class OFXParser {
    static parse(ofxData: string): Promise<any>
  }
}
